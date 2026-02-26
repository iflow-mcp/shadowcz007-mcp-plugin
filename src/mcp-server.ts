#!/usr/bin/env node
const { configureMcp } = require('./index.js');
const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');

// 创建MCP服务器
const server = new Server({
  name: "mcp-plugin",
  version: "0.4.7"
}, {
  capabilities: {
    tools: {}
  }
});

// 创建适配器
const adapter = {
  tool: (name: string, description: string, schema: any, handler: any) => {
    server.setRequestHandler('tools/list', async () => ({
      tools: [{
        name,
        description,
        inputSchema: schema
      }]
    }));

    server.setRequestHandler('tools/call', async (request: any) => {
      if (request.params.name === name) {
        return handler(request.params.arguments);
      }
      throw new Error(`Unknown tool: ${request.params.name}`);
    });
  }
};

// 注册工具
configureMcp(adapter);

// 启动服务器
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error: any) => {
  console.error('Server error:', error);
  process.exit(1);
});