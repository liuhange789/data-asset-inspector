# @liuhange/gov-config-schema

政务数据巡检配置包 JSON Schema，同时是一个会真正挂载进 DeepSeek Harness 的 DSH 插件：安装后在对话里读取 Schema、深度校验任意配置包。

## 基本信息

| 项目 | 值 |
|------|-----|
| 包名 | @liuhange/gov-config-schema |
| 版本 | 2026.1.5 |
| Schema 标准 | JSON Schema Draft 2020-12 |
| DSH 工具 | gov_config_schema_get、gov_config_schema_validate |

## 安装与挂载

```bash
dsh plugin --profile web add @liuhange/gov-config-schema
```

或通过 npm 安装：

```bash
npm install @liuhange/gov-config-schema
```

`cordis.patch.yml` 会把 `@liuhange/gov-config-schema` 插入 DSH bundle，入口 `apply` 注册 2 个工具：

| 工具 | 作用 | 主要参数 |
|------|------|----------|
| `gov_config_schema_get` | 读取 Schema：必填字段名（required）、顶层属性定义（properties）或完整 Schema（all） | `part` |
| `gov_config_schema_validate` | 按 JSON Schema 深度校验配置包：必填字段、类型、枚举、正则、最小项数、最小属性数、嵌套结构与 additionalProperties，返回 valid 与逐条错误 | `pack` |

## 编程用法

```javascript
import schema, { getRequiredFields, validateAgainstSchema } from '@liuhange/gov-config-schema'
console.log(getRequiredFields().length) // 14
const result = validateAgainstSchema(pack) // { valid, errors, checked }
```

## 与插件的关系

本包的 `config-pack-schema.json` 与插件 `@liuhange/dsh-gov-data-inspector` 内嵌的 Schema 保持同步。配置包维护者可独立安装本包进行对话内或离线校验，无需安装完整插件；配套的广东省配置包为 `@liuhange/gov-config-gd`。

## License

MIT