// 资料来源：《Q1回归方程与实证结果_20261123》表 1—5（刘洁交付）
export default {
  description: [
    {
      label: "当年企业发明申请份额", unit: "件", n: 420, mean: 479.52,
      sd: 1503.06, min: 0, p25: 5.83, median: 42.04, p75: 294.64,
      max: 12410.36, zero: 36,
    },
    {
      label: "前五年论文供给", unit: "篇", n: 420, mean: 1876.47,
      sd: 6267.71, min: 0, p25: 7, median: 57.50, p75: 577.50,
      max: 60283, zero: 48,
    },
    {
      label: "上年末可观察专利存量", unit: "件", n: 420, mean: 1199.62,
      sd: 5197.52, min: 0, p25: 1.98, median: 28.49, p75: 303.23,
      max: 67097.21, zero: 62,
    },
  ],
  main: [
    {
      label: "基准", paper: { value: 0.499, se: 0.073, ci: [0.355, 0.643] },
      stock: null, interaction: null,
      yearEffects: "年份固定效应", r2: 0.9819, n: 420, points: 70,
    },
    {
      label: "大类×年", paper: { value: 0.385, se: 0.108 },
      stock: null, interaction: null,
      yearEffects: "技术大类×年份固定效应", r2: 0.9843, n: 420, points: 70,
    },
    {
      label: "存量交互", paper: { value: 0.778, se: 0.145 },
      stock: null, interaction: { value: -0.048, se: 0.017 },
      yearEffects: "年份固定效应", r2: 0.9845, n: 420, points: 70,
    },
    {
      label: "完整交互", paper: { value: 0.367, se: 0.104 },
      stock: { value: 0.756, se: 0.088 }, interaction: { value: -0.062, se: 0.010 },
      yearEffects: "年份固定效应", r2: 0.9895, n: 420, points: 70,
    },
  ],
  alternatives: [
    {
      label: "基准", paper: { value: 0.500, se: 0.073 },
      stock: null, interaction: null,
      yearEffects: "年份固定效应", r2: 0.9821, n: 420, points: 70,
    },
    {
      label: "大类×年", paper: { value: 0.386, se: 0.107 },
      stock: null, interaction: null,
      yearEffects: "技术大类×年份固定效应", r2: 0.9845, n: 420, points: 70,
    },
    {
      label: "存量交互", paper: { value: 0.771, se: 0.145 },
      stock: null, interaction: { value: -0.047, se: 0.017 },
      yearEffects: "年份固定效应", r2: 0.9846, n: 420, points: 70,
    },
    {
      label: "完整交互", paper: { value: 0.364, se: 0.104 },
      stock: { value: 0.755, se: 0.089 }, interaction: { value: -0.062, se: 0.010 },
      yearEffects: "年份固定效应", r2: 0.9896, n: 420, points: 70,
    },
  ],
  windows: [
    { label: "3 年", value: 0.502, se: 0.067, n: 420, points: 70, r2: 0.9822 },
    { label: "5 年", value: 0.499, se: 0.073, n: 420, points: 70, r2: 0.9819 },
    { label: "10 年", value: 0.482, se: 0.080, n: 420, points: 70, r2: 0.9813 },
  ],
  tags: [
    { label: "仅直接", value: 0.649, se: 0.086, n: 420, points: 70, r2: 0.9700 },
    { label: "直接＋语义", value: 0.499, se: 0.073, n: 420, points: 70, r2: 0.9819 },
    { label: "直接＋语义＋近似", value: 0.162, se: 0.063, n: 420, points: 70, r2: 0.9870 },
  ],
  exclusions: [
    {
      label: "AI云与平台服务", value: 0.517, se: 0.076,
      ci: [0.367, 0.666], n: 390, points: 65, r2: 0.9824,
    },
    {
      label: "AI算力与运行优化", value: 0.512, se: 0.078,
      ci: [0.360, 0.665], n: 342, points: 57, r2: 0.9832,
    },
    {
      label: "基础模型与架构", value: 0.468, se: 0.078,
      ci: [0.314, 0.621], n: 366, points: 61, r2: 0.9826,
    },
    {
      label: "数据与知识服务", value: 0.537, se: 0.069,
      ci: [0.402, 0.671], n: 378, points: 63, r2: 0.9820,
    },
    {
      label: "模型训练、适配与推理", value: 0.467, se: 0.086,
      ci: [0.299, 0.636], n: 330, points: 55, r2: 0.9813,
    },
    {
      label: "模型评测与安全", value: 0.497, se: 0.074,
      ci: [0.352, 0.641], n: 378, points: 63, r2: 0.9814,
    },
    {
      label: "知识增强与AI应用", value: 0.415, se: 0.079,
      ci: [0.259, 0.570], n: 336, points: 56, r2: 0.9701,
    },
  ],
  response: {
    p25: { stock: 1.98, value: 0.299 },
    p75: { stock: 303.23, value: 0.010 },
    delta: -0.289,
    pValue: "p < 0.001",
  },
}
