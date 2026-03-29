Implement the following task from PROGRESS.md: $ARGUMENTS

Follow this workflow exactly, completing each step before moving to the next:

## Step 1: Move to In Progress
- Read PROGRESS.md
- Move the specified task from "Backlog" to "In Progress"
- Write the updated PROGRESS.md

## Step 2: Implement
- Read SPEC.md for relevant specifications
- Read existing source files that will be modified or that the new code depends on
- Write the implementation code
- Write tests for the new functionality
- Run `deno task build` to verify the bundle compiles
- Run `deno test --allow-read` to verify all tests pass (new and existing)
- Fix any failures before proceeding

## Step 3: Browser Verification
- Start the dev server: `deno task dev` (background)
- Use the Puppeteer MCP tools to navigate to http://localhost:8000
- Take a screenshot to verify the UI renders correctly
- Use `puppeteer_evaluate` to interact with the new feature (paint elements, trigger behaviors, etc.)
- Take a screenshot showing the new feature working
- Stop the dev server when done

## Step 4: Code Review & Simplify
- Re-read all files you created or modified
- Look for: duplicated code, confusing names, unnecessary complexity, unused code, hardcoded values that should be constants
- Make simplifications and improvements
- Run tests again to confirm nothing broke
- Rebuild the bundle

## Step 5: Retest
- Run `deno test --allow-read` one final time
- Run `deno task build` one final time
- Start dev server and use Puppeteer to take a final screenshot confirming everything still works
- Stop the dev server

## Step 6: Manual Test Handoff
- Tell the user exactly what to test manually in the browser:
  - How to start the dev server (`deno task dev`)
  - What elements/features to interact with
  - What behavior to look for to confirm the feature works
  - Any edge cases to try
- Wait for the user's confirmation that it works

## Step 7: Mark Done
- Only after the user confirms the manual test passed:
- Read PROGRESS.md
- Move the task from "In Progress" to "Done" with today's date
- Add a brief summary of what was implemented under the task
- Add any relevant notes to the Notes section at the bottom
- Write the updated PROGRESS.md
