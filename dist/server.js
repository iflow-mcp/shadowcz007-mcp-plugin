#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const index_js_1 = require("@modelcontextprotocol/sdk/server/index.js");
const stdio_js_1 = require("@modelcontextprotocol/sdk/server/stdio.js");
const types_js_1 = require("@modelcontextprotocol/sdk/types.js");
const server = new index_js_1.Server({
    name: "mcp-plugin",
    version: "0.4.7",
}, {
    capabilities: {
        tools: {},
    },
});
// 定义工具列表
const tools = [
    {
        name: "test-echo",
        description: "Echo back the input message",
        inputSchema: {
            type: "object",
            properties: {
                message: {
                    type: "string",
                    description: "Message to echo back"
                }
            },
            required: ["message"]
        }
    },
    {
        name: "get-current-time",
        description: "Get the current date and time",
        inputSchema: {
            type: "object",
            properties: {}
        }
    },
    {
        name: "math-add",
        description: "Add two numbers together",
        inputSchema: {
            type: "object",
            properties: {
                a: {
                    type: "number",
                    description: "First number"
                },
                b: {
                    type: "number",
                    description: "Second number"
                }
            },
            required: ["a", "b"]
        }
    }
];
// 处理工具列表请求
server.setRequestHandler(types_js_1.ListToolsRequestSchema, async () => {
    return { tools };
});
// 处理工具调用请求
server.setRequestHandler(types_js_1.CallToolRequestSchema, async (request) => {
    const name = request.params.name;
    const args = request.params.arguments || {};
    if (name === "test-echo") {
        const message = args.message;
        return {
            content: [
                {
                    type: "text",
                    text: `Echo: ${message}`
                }
            ]
        };
    }
    if (name === "get-current-time") {
        const now = new Date();
        return {
            content: [
                {
                    type: "text",
                    text: `Current time: ${now.toISOString()}`
                }
            ]
        };
    }
    if (name === "math-add") {
        const a = args.a;
        const b = args.b;
        const result = a + b;
        return {
            content: [
                {
                    type: "text",
                    text: `${a} + ${b} = ${result}`
                }
            ]
        };
    }
    throw new Error(`Unknown tool: ${name}`);
});
async function main() {
    const transport = new stdio_js_1.StdioServerTransport();
    await server.connect(transport);
    console.error("MCP server running on stdio");
}
main().catch((error) => {
    console.error("Server error:", error);
    process.exit(1);
});
