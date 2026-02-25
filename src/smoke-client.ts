import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createLearningServer } from "./server.ts";

function printSection(title: string, value: unknown): void {
  console.log(`\n=== ${title} ===`);
  console.log(JSON.stringify(value, null, 2));
}

async function main(): Promise<void> {
  const server = createLearningServer();
  const client = new Client({
    name: "learning-mcp-smoke-client",
    version: "0.1.0",
  });

  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

  const tools = await client.listTools();
  printSection(
    "tools",
    tools.tools.map((tool) => ({ name: tool.name, description: tool.description }))
  );

  const sumResult = await client.callTool({
    name: "sum_numbers",
    arguments: {
      a: 7,
      b: 35,
    },
  });
  printSection("sum_numbers result", sumResult);

  const resource = await client.readResource({
    uri: "note://quickstart",
  });
  printSection("note://quickstart", resource);

  const prompt = await client.getPrompt({
    name: "review_snippet",
    arguments: {
      language: "TypeScript",
      snippet: "function add(a:number,b:number){return a+b;}",
    },
  });
  printSection("review_snippet prompt", prompt);

  await client.close();
  await server.close();
}

main().catch((error) => {
  console.error("[smoke-client] failed", error);
  process.exit(1);
});
