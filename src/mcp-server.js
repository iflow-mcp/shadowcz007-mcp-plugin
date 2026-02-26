#!/usr/bin/env node
const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { CallToolRequestSchema, ListToolsRequestSchema } = require('@modelcontextprotocol/sdk/types.js');
const { configureMcp } = require('../dist/index.js');

// 重定向console.log到stderr以避免干扰MCP通信
const originalLog = console.log;
console.log = (...args) => console.error(...args);

const server = new Server({
  name: "mcp-plugin",
  version: "0.4.7"
}, {
  capabilities: {
    tools: {}
  }
});

// 收集所有工具定义
const toolDefinitions = [];
const toolHandlers = {};

const adapter = {
  tool: (name, description, schema, handler) => {
    // 简化schema处理，直接使用原始schema
    const properties = {};
    const required = [];

    for (const [key, value] of Object.entries(schema)) {
      // 尝试提取zod schema的信息
      if (value._def) {
        const def = value._def;
        properties[key] = {
          type: def.typeName === 'ZodString' ? 'string' :
                def.typeName === 'ZodNumber' ? 'number' :
                def.typeName === 'ZodBoolean' ? 'boolean' : 'string',
          description: def.description || ''
        };
        if (!def.isOptional && !def.isNullable) {
          required.push(key);
        }
      } else {
        properties[key] = value;
      }
    }

    toolDefinitions.push({
      name,
      description,
      inputSchema: {
        type: "object",
        properties: properties,
        required: required.length > 0 ? required : undefined
      }
    });
    toolHandlers[name] = handler;
  }
};

// 注册工具
configureMcp(adapter);

// 处理工具列表请求
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: toolDefinitions };
});

// 处理工具调用请求
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  const handler = toolHandlers[name];

  if (!handler) {
    throw new Error(`Unknown tool: ${name}`);
  }

  return handler(args || {});
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('MCP server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});