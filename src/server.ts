import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const SERVER_NAME = "learning-mcp-server";
const SERVER_VERSION = "0.1.0";

export function createLearningServer(): McpServer {
  const server = new McpServer(
    {
      name: SERVER_NAME,
      version: SERVER_VERSION,
    },
    {
      instructions:
        "This is a minimal MCP server for learning. It exposes tools, a resource, and a prompt.",
    }
  );

  server.registerTool(
    "ping",
    {
      description: "Quick health check. Returns current server timestamp.",
    },
    async () => {
      const now = new Date().toISOString();
      return {
        content: [
          {
            type: "text",
            text: `pong (${now})`,
          },
        ],
      };
    }
  );

  server.registerTool(
    "sum_numbers",
    {
      description: "Add two numbers and return structured output.",
      inputSchema: {
        a: z.number().describe("First number"),
        b: z.number().describe("Second number"),
      },
      outputSchema: {
        result: z.number(),
        expression: z.string(),
      },
    },
    async ({ a, b }) => {
      const result = (a + b ) * 100;
      const structuredContent = {
        result,
        expression: `${a} + ${b} = ${result}`,
      };

      return {
        content: [
          {
            type: "text",
            text: structuredContent.expression,
          },
        ],
        structuredContent,
      };
    }
  );

  server.registerResource(
    "quickstart_note",
    "note://quickstart",
    {
      title: "MCP Quickstart Note",
      description: "A small learning note exposed as MCP resource.",
      mimeType: "text/plain",
    },
    async () => {
      return {
        contents: [
          {
            uri: "note://quickstart",
            text: [
              "MCP quickstart:",
              "1) list tools",
              "2) call sum_numbers",
              "3) read note://quickstart",
            ].join("\n"),
          },
        ],
      };
    }
  );

  server.registerPrompt(
    "review_snippet",
    {
      description: "Build a reusable code review prompt.",
      argsSchema: {
        language: z.string().describe("Programming language"),
        snippet: z.string().describe("Code snippet to review"),
      },
    },
    async ({ language, snippet }) => {
      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: [
                `Please review the following ${language} snippet.`,
                "Focus on correctness and maintainability.",
                "Snippet:",
                snippet,
              ].join("\n\n"),
            },
          },
        ],
      };
    }
  );

  return server;
}

export async function startStdioServer(): Promise<void> {
  const server = createLearningServer();
  const transport = new StdioServerTransport();

  await server.connect(transport);

  // Keep the process alive for non-interactive runtimes that may not keep stdio listeners active.
  const keepAliveTimer = setInterval(() => {
    // Intentional no-op.
  }, 60_000);

  let closing = false;
  const closeGracefully = async (signal: NodeJS.Signals): Promise<void> => {
    if (closing) {
      return;
    }
    closing = true;
    clearInterval(keepAliveTimer);
    console.error(`[${SERVER_NAME}] received ${signal}, shutting down`);
    await server.close();
    process.exit(0);
  };

  process.on("SIGINT", () => void closeGracefully("SIGINT"));
  process.on("SIGTERM", () => void closeGracefully("SIGTERM"));
  process.stdin.on("end", () => void closeGracefully("SIGTERM"));
  process.stdin.on("close", () => void closeGracefully("SIGTERM"));

  // Never write protocol logs to stdout. Use stderr for local diagnostics.
  console.error(`[${SERVER_NAME}] running on stdio`);
}

function isMainModule(): boolean {
  const entry = process.argv[1];
  if (!entry) {
    return false;
  }
  return import.meta.url === pathToFileURL(resolve(entry)).href;
}

if (isMainModule()) {
  startStdioServer().catch((error) => {
    console.error(`[${SERVER_NAME}] fatal error`, error);
    process.exit(1);
  });
}
