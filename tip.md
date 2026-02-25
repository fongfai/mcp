 ```ts
 这个项目里的 MCP，本质是把你的能力标准化暴露给 Codex/LLM：
  可以暴露 3 类能力，Tool（可执行动作）、Resource（可读取数据）、Prompt（可复用提示模板）。

  registerPrompt 是干嘛的

  - 位置：server.ts:96 (/home/fezhang/mcp/src/server.ts:96)
  - 作用：注册一个“提示模板接口”。客户端调用它时，服务端返回 messages（提示词内容），让模型按这个模板工作。
  - 你的例子 review_snippet：输入 language/snippet，返回一段用于代码审查的 prompt。
  - 关键点：它通常不做副作用操作（不像 tool 可能调用 API/写数据），它主要是“组织提示词”。

  这个项目里其他 MCP 方法做什么

  - new McpServer(...)
    位置：server.ts:10 (/home/fezhang/mcp/src/server.ts:10)
    创建 MCP 服务，声明服务名、版本、instructions（给客户端的说明）。
  - registerTool(name, config, handler)
    位置：server.ts:21 (/home/fezhang/mcp/src/server.ts:21)、server.ts:39 (/home/fezhang/mcp/src/server.ts:39)
    注册可调用动作。
    ping 是无参工具；sum_numbers 有输入/输出 schema，支持结构化返回。
  - registerResource(name, uri, meta, readCallback)
    位置：server.ts:71 (/home/fezhang/mcp/src/server.ts:71)
    注册只读资源，客户端按 URI 读取。你的例子是 note://quickstart。
  - server.connect(transport)
    位置：server.ts:132 (/home/fezhang/mcp/src/server.ts:132)
    把 MCP server 挂到传输层（这里是 stdio），开始收发协议消息。
  - server.close()
    位置：server.ts:147 (/home/fezhang/mcp/src/server.ts:147)
    优雅关闭连接。

  你代码里的辅助函数（不是 MCP 协议方法）

  - createLearningServer()
    位置：server.ts:9 (/home/fezhang/mcp/src/server.ts:9)
    组装并返回 server 实例，便于复用（比如给 smoke test 用）。
  - startStdioServer()
    位置：server.ts:128 (/home/fezhang/mcp/src/server.ts:128)
    启动 stdio 模式服务，处理进程信号与退出。
  - isMainModule()
    位置：server.ts:160 (/home/fezhang/mcp/src/server.ts:160)
    判断当前文件是不是直接执行入口。

  Smoke Client 里对应调用方法

  - client.listTools()：列出 tools（smoke-client.ts:21 (/home/fezhang/mcp/src/smoke-client.ts:21)）
  - client.callTool()：调用 tool（smoke-client.ts:27 (/home/fezhang/mcp/src/smoke-client.ts:27)）
  - client.readResource()：读取资源（smoke-client.ts:36 (/home/fezhang/mcp/src/smoke-client.ts:36)）
  - client.getPrompt()：获取 prompt 模板（smoke-client.ts:41 (/home/fezhang/mcp/src/smoke-client.ts:41)）

  一句话区分：

  - 要“做事”用 registerTool
  - 要“给数据”用 registerResource
  - 要“给提示模板”用 registerPrompt


```