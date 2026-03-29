import * as esbuild from "npm:esbuild@0.24.2";

const isWatch = Deno.args.includes("--watch");

const buildOptions: esbuild.BuildOptions = {
  entryPoints: ["src/main.ts"],
  bundle: true,
  outfile: "static/bundle.js",
  format: "esm" as const,
  sourcemap: true,
  target: "es2022",
};

if (isWatch) {
  const ctx = await esbuild.context(buildOptions);
  await ctx.watch();
  console.log("Watching for changes...");
} else {
  await esbuild.build(buildOptions);
  console.log("Built static/bundle.js");
  esbuild.stop();
  Deno.exit(0);
}

const CONTENT_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".map": "application/json",
};

Deno.serve({ port: 8000 }, async (req: Request): Promise<Response> => {
  const url = new URL(req.url);
  let path = url.pathname;
  if (path === "/") path = "/index.html";

  try {
    const file = await Deno.readFile(`./static${path}`);
    const ext = path.substring(path.lastIndexOf("."));
    const contentType = CONTENT_TYPES[ext] || "application/octet-stream";
    return new Response(file, {
      headers: {
        "content-type": contentType,
        "cache-control": "no-cache",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
});

console.log("Server running at http://localhost:8000");
