import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))

export const name = '@liuhange/gov-config-schema'
export const inject = ['tools'] as const

export const schema: Record<string, unknown> = JSON.parse(
  readFileSync(resolve(__dirname, '../config-pack-schema.json'), 'utf8')
)

export function getSchema(): Record<string, unknown> {
  return schema
}

export function getRequiredFields(): string[] {
  return (schema.required as string[]) ?? []
}

export function getProperties(): Record<string, unknown> {
  return (schema.properties as Record<string, unknown>) ?? {}
}

export function validateConfigPack(pack: Record<string, unknown>): { valid: boolean; errors: string[] } {
  const errors: string[] = []
  if (!pack || typeof pack !== 'object' || Array.isArray(pack)) {
    return { valid: false, errors: ['config pack must be a JSON object'] }
  }
  const required = (schema.required as string[]) ?? []
  for (const field of required) {
    if (!(field in pack)) {
      errors.push(`Missing required field: ${field}`)
    }
  }
  return { valid: errors.length === 0, errors }
}

type JsonSchema = Record<string, unknown>

function typeMatches(value: unknown, expected: string): boolean {
  if (expected === 'null') return value === null
  if (expected === 'array') return Array.isArray(value)
  if (expected === 'object') return typeof value === 'object' && value !== null && !Array.isArray(value)
  if (expected === 'integer') return typeof value === 'number' && Number.isInteger(value)
  if (expected === 'number') return typeof value === 'number' && Number.isFinite(value)
  return typeof value === expected
}

function checkNode(value: unknown, node: JsonSchema, path: string, errors: string[]): void {
  const expected = node.type
  if (typeof expected === 'string') {
    if (!typeMatches(value, expected)) {
      errors.push(`${path}: expected ${expected}`)
      return
    }
  } else if (Array.isArray(expected)) {
    if (!expected.some((t) => typeof t === 'string' && typeMatches(value, t))) {
      errors.push(`${path}: expected one of ${expected.join('|')}`)
      return
    }
  }

  if (Array.isArray(node.enum) && !node.enum.some((e) => e === value)) {
    errors.push(`${path}: must be one of ${node.enum.map((e) => JSON.stringify(e)).join(', ')}`)
  }

  if (typeof value === 'string') {
    if (typeof node.minLength === 'number' && value.length < node.minLength) {
      errors.push(`${path}: shorter than ${node.minLength}`)
    }
    if (typeof node.pattern === 'string') {
      try {
        if (!new RegExp(node.pattern).test(value)) errors.push(`${path}: does not match pattern ${node.pattern}`)
      } catch {
        errors.push(`${path}: invalid pattern in schema`)
      }
    }
  }

  if (typeof value === 'number') {
    if (typeof node.minimum === 'number' && value < node.minimum) errors.push(`${path}: below minimum ${node.minimum}`)
    if (typeof node.maximum === 'number' && value > node.maximum) errors.push(`${path}: above maximum ${node.maximum}`)
  }

  if (Array.isArray(value)) {
    if (typeof node.minItems === 'number' && value.length < node.minItems) {
      errors.push(`${path}: fewer than ${node.minItems} items`)
    }
    if (node.items && typeof node.items === 'object' && !Array.isArray(node.items)) {
      value.forEach((item, i) => checkNode(item, node.items as JsonSchema, `${path}[${i}]`, errors))
    }
  }

  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>
    const keys = Object.keys(obj)
    if (typeof node.minProperties === 'number' && keys.length < node.minProperties) {
      errors.push(`${path}: fewer than ${node.minProperties} properties`)
    }
    const required = Array.isArray(node.required) ? (node.required as string[]) : []
    for (const key of required) {
      if (!(key in obj)) errors.push(`${path}.${key}: missing required field`)
    }
    const props = (node.properties as Record<string, JsonSchema> | undefined) ?? {}
    for (const [key, child] of Object.entries(props)) {
      if (key in obj) checkNode(obj[key], child, `${path}.${key}`, errors)
    }
    if (node.additionalProperties && typeof node.additionalProperties === 'object' && !Array.isArray(node.additionalProperties)) {
      for (const key of keys) {
        if (!(key in props)) checkNode(obj[key], node.additionalProperties as JsonSchema, `${path}.${key}`, errors)
      }
    }
  }
}

export function validateAgainstSchema(pack: Record<string, unknown>): { valid: boolean; errors: string[]; checked: string[] } {
  const errors: string[] = []
  checkNode(pack, schema as JsonSchema, 'configPack', errors)
  return { valid: errors.length === 0, errors, checked: getRequiredFields() }
}

type ReportToolLike = {
  name: string
  description: string
  parameters: Record<string, unknown>
  execute: (...args: any[]) => Promise<unknown>
}

/** DSH 工具契约要求 execute 返回对象、output.render 是函数；统一收进 { report }。 */
function withReportShape<T extends ReportToolLike>(definition: T) {
  return {
    ...definition,
    output: {
      schema: {
        type: 'object',
        properties: { report: { type: 'string' } },
        required: ['report'],
      },
      render: (_args: unknown, value: { report: string }) => [{ type: 'text' as const, text: value.report }],
    },
    async execute(args: Record<string, unknown>) {
      const result = await definition.execute(args)
      return { report: typeof result === 'string' ? result : JSON.stringify(result) }
    },
  }
}

export function apply(rawCtx: { tools: { register: (tool: unknown) => void } }) {
  const ctx = {
    tools: {
      register: (tool: ReportToolLike & Record<string, unknown>) => rawCtx.tools.register(withReportShape(tool)),
    },
  }

  ctx.tools.register({
    name: 'gov_config_schema_get',
    description: '读取政务数据巡检配置包的 JSON Schema（Draft 2020-12）：必填字段列表、顶层属性定义或完整 Schema',
    parameters: {
      type: 'object',
      properties: {
        part: {
          type: 'string',
          enum: ['required', 'properties', 'all'],
          default: 'required',
          description: 'required 只返回必填字段名；properties 返回各字段的 Schema；all 返回完整 Schema',
        },
      },
    },
    async execute(args: Record<string, unknown>) {
      const part = typeof args?.part === 'string' ? args.part : 'required'
      if (part === 'required') {
        return JSON.stringify({ part, $schema: schema.$schema, required: getRequiredFields() })
      }
      if (part === 'properties') {
        return JSON.stringify({ part, properties: getProperties() })
      }
      if (part === 'all') {
        return JSON.stringify({ part, schema })
      }
      return JSON.stringify({ error: 'GOV_CONFIG_SCHEMA_PART_INVALID', message: `unknown part: ${part}`, available: ['required', 'properties', 'all'] })
    },
  })

  ctx.tools.register({
    name: 'gov_config_schema_validate',
    description: '按 JSON Schema 深度校验一份政务数据巡检配置包（必填字段、类型、枚举、正则、最小项数、嵌套结构），返回是否合法与逐条错误',
    parameters: {
      type: 'object',
      properties: {
        pack: { type: 'object', description: '待校验的配置包对象' },
      },
      required: ['pack'],
    },
    async execute(args: Record<string, unknown>) {
      if (!args?.pack || typeof args.pack !== 'object' || Array.isArray(args.pack)) {
        return JSON.stringify({
          valid: false,
          errors: ['GOV_CONFIG_PACK_INVALID_INPUT: pack must be a JSON object'],
          checked: getRequiredFields(),
        })
      }
      return JSON.stringify(validateAgainstSchema(args.pack as Record<string, unknown>))
    },
  })
}

export default schema