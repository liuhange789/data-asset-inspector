# @liuhange/gov-config-gd

广东省政务数据巡检配置包，同时是一个会真正挂载进 DeepSeek Harness 的 DSH 插件：安装后在对话里直接查配置包、检索政策依据、校验配置包。

## 基本信息

| 项目 | 值 |
|------|-----|
| 包名 | @liuhange/gov-config-gd |
| 版本 | 2026.1.5 |
| 地区 | 广东省 |
| configPackId | gd-gov-2026 |
| DSH 工具 | gov_config_pack_get、gov_config_policy_lookup、gov_config_validate_pack |

## 安装与挂载

```bash
dsh plugin --profile web add @liuhange/gov-config-gd
```

或通过 npm 安装：

```bash
npm install @liuhange/gov-config-gd
```

`cordis.patch.yml` 会把 `@liuhange/gov-config-gd` 插入 DSH bundle，入口 `apply` 注册 3 个工具：

| 工具 | 作用 | 主要参数 |
|------|------|----------|
| `gov_config_pack_get` | 读取配置包的指定部分（meta / policyBasis / requiredFields / formatRules / localStandardTerms / logicErrorRules / scoringWeights / itemTypeMatching / severityMapping / gbtMapping / dataSourcePriority / all） | `section` |
| `gov_config_policy_lookup` | 按关键词检索政策依据（文件名、文号、核心要求），不传关键词返回全部 6 条 | `keyword` |
| `gov_config_validate_pack` | 校验一份配置包的关键字段（configPackId、region、configPackVersion、policyBasis）；不传 pack 校验内置配置包 | `pack` |

设置环境变量（其他巡检插件按此定位配置包）：

```bash
export GOV_CONFIG_PACK_PACKAGE=@liuhange/gov-config-gd
```

## 内容

- 政策依据：含粤府办、粤府、GB/T 47949/47950 等 6 条政策与标准文件
- 必填字段（14 项）、格式规则、逻辑规则
- 标准词表（材料词 + 条件词）
- 评分权重、国标映射、数据源凭证与优先级（省级优先）

## 编程用法

```javascript
import configPack, { getPolicyBasis, validateConfig } from '@liuhange/gov-config-gd'
console.log(getPolicyBasis().length) // 6
```

## 校验

使用 `@liuhange/gov-config-schema` 深度校验：

```bash
dsh plugin --profile web add @liuhange/gov-config-schema
```

安装后在对话里调用 `gov_config_schema_validate`，或导入 `validateAgainstSchema` 做离线校验。

## License

MIT