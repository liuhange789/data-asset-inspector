import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = dirname(fileURLToPath(import.meta.url));
export const name = '@liuhange/gov-config-gd';
export const inject = ['tools'];
export const configPack = JSON.parse(readFileSync(resolve(__dirname, '../config-pack.json'), 'utf8'));
export const region = configPack.region;
export const configPackId = configPack.configPackId;
export const configPackVersion = configPack.configPackVersion;
export function getPolicyBasis() {
    return configPack.policyBasis;
}
export function getRequiredFields() {
    return configPack.requiredFields;
}
export function getFormatRules() {
    return configPack.formatRules;
}
export function getScoringWeights() {
    return configPack.scoringWeights;
}
export function loadConfig() {
    return configPack;
}
export function validateConfig(pack) {
    const errors = [];
    if (!pack || typeof pack !== 'object') {
        return { valid: false, errors: ['config pack must be a JSON object'] };
    }
    if (!pack.configPackId || typeof pack.configPackId !== 'string') {
        errors.push('configPackId must be a non-empty string');
    }
    if (!pack.region || typeof pack.region !== 'string') {
        errors.push('region must be a non-empty string');
    }
    if (!pack.configPackVersion || typeof pack.configPackVersion !== 'string') {
        errors.push('configPackVersion must be a non-empty string');
    }
    if (!Array.isArray(pack.policyBasis)) {
        errors.push('policyBasis must be an array');
    }
    return { valid: errors.length === 0, errors };
}
const SECTION_KEYS = {
    meta: ['configPackId', 'region', 'configPackVersion'],
    policyBasis: ['policyBasis'],
    requiredFields: ['requiredFields'],
    formatRules: ['formatRules'],
    localStandardTerms: ['localStandardTerms'],
    logicErrorRules: ['logicErrorRules'],
    scoringWeights: ['scoringWeights'],
    itemTypeMatching: ['itemTypeMatching'],
    severityMapping: ['severityMapping'],
    gbtMapping: ['gbtMapping'],
    dataSourcePriority: ['dataSourcePriority'],
};
/** DSH 工具契约要求 execute 返回对象、output.render 是函数；统一收进 { report }。 */
function withReportShape(definition) {
    return {
        ...definition,
        output: {
            schema: {
                type: 'object',
                properties: { report: { type: 'string' } },
                required: ['report'],
            },
            render: (_args, value) => [{ type: 'text', text: value.report }],
        },
        async execute(args) {
            const result = await definition.execute(args);
            return { report: typeof result === 'string' ? result : JSON.stringify(result) };
        },
    };
}
export function apply(rawCtx) {
    const ctx = {
        tools: {
            register: (tool) => rawCtx.tools.register(withReportShape(tool)),
        },
    };
    ctx.tools.register({
        name: 'gov_config_pack_get',
        description: '读取广东省政务数据巡检配置包（gd-gov-2026）的指定部分：元信息、政策依据、必填字段、格式规则、标准词表、逻辑规则、评分权重、国标映射、数据源优先级等',
        parameters: {
            type: 'object',
            properties: {
                section: {
                    type: 'string',
                    enum: ['all', ...Object.keys(SECTION_KEYS)],
                    default: 'meta',
                    description: '要读取的部分，all 返回完整配置包，默认 meta',
                },
            },
        },
        async execute(args) {
            const section = typeof args?.section === 'string' ? args.section : 'meta';
            if (section === 'all') {
                return JSON.stringify({ section, data: configPack });
            }
            const keys = SECTION_KEYS[section];
            if (!keys) {
                return JSON.stringify({
                    error: 'GOV_CONFIG_SECTION_INVALID',
                    message: `unknown section: ${section}`,
                    available: ['all', ...Object.keys(SECTION_KEYS)],
                });
            }
            const data = {};
            for (const key of keys)
                data[key] = configPack[key];
            return JSON.stringify({ section, data });
        },
    });
    ctx.tools.register({
        name: 'gov_config_policy_lookup',
        description: '按关键词检索广东省配置包的政策依据（文件名、文号、核心要求），不传关键词则返回全部政策依据',
        parameters: {
            type: 'object',
            properties: {
                keyword: { type: 'string', description: '关键词，如 粤府办、GB/T、政务服务；不传返回全部' },
            },
        },
        async execute(args) {
            const kw = typeof args?.keyword === 'string' ? args.keyword.trim().toLowerCase() : '';
            const all = configPack.policyBasis;
            const matched = kw
                ? all.filter((item) => [item.name, item.docNumber, item.coreRequirement].some((v) => typeof v === 'string' && v.toLowerCase().includes(kw)))
                : all;
            return JSON.stringify({ keyword: kw || null, total: all.length, matched: matched.length, policyBasis: matched });
        },
    });
    ctx.tools.register({
        name: 'gov_config_validate_pack',
        description: '校验一份广东省政务数据巡检配置包的关键字段是否合法（configPackId、region、configPackVersion、policyBasis）；不传 pack 则校验内置配置包',
        parameters: {
            type: 'object',
            properties: {
                pack: { type: 'object', description: '待校验的配置包对象；省略时校验内置的广东省配置包' },
            },
        },
        async execute(args) {
            const target = args?.pack && typeof args.pack === 'object' ? args.pack : configPack;
            const result = validateConfig(target);
            return JSON.stringify({
                source: args?.pack ? 'input' : 'bundled',
                configPackId: target?.configPackId ?? null,
                region: target?.region ?? null,
                ...result,
            });
        },
    });
}
export default configPack;
//# sourceMappingURL=index.js.map