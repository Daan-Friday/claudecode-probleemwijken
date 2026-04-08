import { loadConfig, isSoundEnabled, isNotificationEnabled, getMessage } from "./config"
import type { EventType } from "./config"
import { playRandomSound } from "./sound"
import { sendNotification } from "./notify"

function readStdin(): Promise<string> {
  return new Promise((resolve) => {
    let data = ""
    process.stdin.setEncoding("utf-8")
    process.stdin.on("data", (chunk) => { data += chunk })
    process.stdin.on("end", () => resolve(data))
    // If stdin is not piped, resolve immediately
    if (process.stdin.isTTY) resolve("")
  })
}

async function handleEvent(
  eventType: EventType,
  projectName: string | null
): Promise<void> {
  const config = loadConfig()

  if (!config.enabled) return

  const promises: Promise<void>[] = []

  if (isSoundEnabled(config, eventType)) {
    promises.push(playRandomSound(config))
  }

  if (isNotificationEnabled(config, eventType)) {
    const title = projectName ? `Claude Code (${projectName})` : "Claude Code"
    const message = getMessage(config, eventType)
    promises.push(sendNotification(title, message, config.notifications.timeout))
  }

  await Promise.allSettled(promises)
}

async function main(): Promise<void> {
  const eventType = process.argv[2] as EventType | undefined

  if (!eventType || !["complete", "permission", "subagent_complete", "error"].includes(eventType)) {
    process.exit(0)
  }

  let projectName: string | null = null

  try {
    const stdinData = await readStdin()
    if (stdinData) {
      const parsed = JSON.parse(stdinData)
      const cwd = parsed.cwd as string | undefined
      if (cwd) {
        projectName = cwd.split("/").pop() ?? null
      }
    }
  } catch {
    // Stdin parsing failed, continue without project name
  }

  await handleEvent(eventType, projectName)
}

main()
  .then(() => process.exit(0))
  .catch(() => process.exit(0))
