export const tactileDefinitions={
  "lever": {
    "subject": "physics",
    "label": "杠杆平衡",
    "fields": [
      [
        "left",
        "左侧质量",
        1,
        10,
        0.5,
        4,
        "kg"
      ],
      [
        "right",
        "右侧质量",
        1,
        10,
        0.5,
        3,
        "kg"
      ],
      [
        "arm",
        "右侧力臂",
        0.2,
        2,
        0.1,
        1,
        "m"
      ]
    ],
    "formula": "τ=mgℓ",
    "assumption": "左力臂固定1m；忽略杆重与支点摩擦。 杆由外部约束保持水平；动画依次标出力与力臂，不模拟转动。",
    "intro": "改变砝码与力臂，找出保持水平的条件。",
    "guide": "先比较两侧质量，再改变右侧力臂，观察力矩何时相等。",
    "courseId": "physics-statics",
    "metrics": [
      [
        "leftTorque",
        "左侧力矩"
      ],
      [
        "rightTorque",
        "右侧力矩"
      ],
      [
        "net",
        "净力矩"
      ]
    ],
    "chapterId": "physics-statics-3"
  },
  "collision": {
    "subject": "physics",
    "label": "碰撞守恒",
    "fields": [
      [
        "m1",
        "左车质量",
        0.2,
        5,
        0.2,
        1,
        "kg"
      ],
      [
        "m2",
        "右车质量",
        0.2,
        5,
        0.2,
        1,
        "kg"
      ],
      [
        "speed",
        "入射速度",
        0,
        5,
        0.1,
        2,
        "m/s"
      ],
      [
        "elasticity",
        "恢复系数",
        0,
        1,
        0.1,
        1,
        ""
      ]
    ],
    "formula": "m₁u₁=m₁v₁+m₂v₂",
    "assumption": "一维无外力碰撞，右车初始静止；恢复系数0为完全非弹性、1为弹性。 进度轴按碰撞前后分段示意，非真实秒数；速度为零时不发生碰撞。",
    "intro": "让两辆小车相撞，比较动量与动能。",
    "guide": "先用相同质量试一次，再改变恢复系数，比较碰撞后的速度。",
    "courseId": "physics-statics",
    "metrics": [
      [
        "momentum",
        "碰撞前动量"
      ],
      [
        "finalMomentum",
        "碰撞后动量"
      ],
      [
        "energyAfter",
        "碰撞后动能"
      ]
    ],
    "chapterId": "physics-statics-6"
  },
  "conduction": {
    "subject": "physics",
    "label": "热传导",
    "fields": [
      [
        "hot",
        "热端温度",
        20,
        100,
        5,
        80,
        "°C"
      ],
      [
        "cold",
        "冷端温度",
        0,
        20,
        2,
        10,
        "°C"
      ],
      [
        "conductivity",
        "热导率",
        10,
        400,
        10,
        200,
        "W/(m·K)"
      ],
      [
        "length",
        "棒长",
        0.1,
        1,
        0.1,
        0.5,
        "m"
      ]
    ],
    "formula": "Q̇=kA(T热−T冷)/L",
    "assumption": "稳态一维导热，截面积1cm²，侧面绝热。 流动箭头只示意稳态热流方向，不是瞬态温度模拟。",
    "intro": "改变温差、棒长与材料，观察热量如何传递。",
    "guide": "温差不变时把棒长加倍，检验热流是否减半。",
    "courseId": "physics-transport",
    "metrics": [
      [
        "flux",
        "热流功率"
      ],
      [
        "hot",
        "热端温度"
      ],
      [
        "cold",
        "冷端温度"
      ]
    ],
    "chapterId": "physics-transport-2"
  },
  "refraction": {
    "subject": "physics",
    "label": "光的折射",
    "fields": [
      [
        "angle",
        "入射角",
        0,
        85,
        1,
        40,
        "°"
      ],
      [
        "n1",
        "入射介质折射率",
        1,
        2,
        0.1,
        1,
        ""
      ],
      [
        "n2",
        "透射介质折射率",
        1,
        2,
        0.1,
        1.5,
        ""
      ]
    ],
    "formula": "n₁sinθ₁=n₂sinθ₂",
    "assumption": "平面界面，角度相对法线；超过临界角时全反射，无透射光线。 动画逐段构造光路，不代表光传播的真实速度。",
    "intro": "让光线穿过两种介质，寻找折射与全反射。",
    "guide": "将入射介质折射率调高，再增大入射角，寻找临界角。",
    "courseId": "physics-transport",
    "metrics": [
      [
        "angle",
        "入射角"
      ],
      [
        "refracted",
        "折射角"
      ],
      [
        "critical",
        "临界角"
      ]
    ],
    "chapterId": "physics-transport-4"
  },
  "abtest": {
    "subject": "data",
    "label": "A/B差值与标准误",
    "fields": [
      [
        "a",
        "A成功比例",
        0.01,
        0.99,
        0.01,
        0.4,
        ""
      ],
      [
        "b",
        "B成功比例",
        0.01,
        0.99,
        0.01,
        0.5,
        ""
      ],
      [
        "n",
        "每组样本量",
        10,
        1000,
        10,
        100,
        ""
      ]
    ],
    "formula": "SE=√[pA(1−pA)/n+pB(1−pB)/n]",
    "assumption": "独立二项样本的正态近似区间；极端比例或小样本时近似可能不佳。 播放依次绘制 A、B 与差值区间，不模拟重复抽样。",
    "intro": "比较两组比例，区分差异大小与估计误差。",
    "guide": "保持比例不变，增大每组样本量，检查区间宽度如何变化。",
    "courseId": "data-inference",
    "metrics": [
      [
        "difference",
        "比例差 B−A"
      ],
      [
        "se",
        "差值标准误"
      ],
      [
        "low",
        "区间下界"
      ],
      [
        "high",
        "区间上界"
      ]
    ],
    "chapterId": "random-experiment"
  },
  "pca": {
    "subject": "data",
    "label": "二维主成分",
    "fields": [
      [
        "angle",
        "样本方向",
        -90,
        90,
        5,
        30,
        "°"
      ],
      [
        "spread",
        "横向离散度",
        0.1,
        1,
        0.1,
        0.3,
        ""
      ]
    ],
    "formula": "Σv=λv",
    "assumption": "30个固定二维样本，中心化但不标准化；方向正负等价。 动画是中心化样本的正交投影；原始样本以浅色保留。",
    "intro": "把二维样本投影到最能保留变化的方向。",
    "guide": "增大横向离散度，观察第一主轴保留的方差是否下降。",
    "courseId": "data-dimension",
    "chapterId": "data-dimension-principal-directions",
    "metrics": [
      [
        "lambda1",
        "第一主成分方差"
      ],
      [
        "lambda2",
        "第二主成分方差"
      ],
      [
        "explained",
        "第一主成分解释比例"
      ]
    ],
    "chapterId": "clustering-scale"
  },
  "roc": {
    "subject": "data",
    "label": "ROC阈值",
    "fields": [
      [
        "threshold",
        "目标阈值",
        0,
        1,
        0.05,
        0.5,
        ""
      ]
    ],
    "formula": "TPR=TP/(TP+FN)；FPR=FP/(FP+TN)",
    "assumption": "固定20条带真实标签的分数；分数≥阈值判正，不表示概率已校准。 播放从 1 逐步扫描到目标阈值，读数对应当前阈值。",
    "intro": "移动分类阈值，比较漏报与误报的取舍。",
    "guide": "从阈值 1 扫描到目标阈值，观察曲线上的位置和计数。",
    "courseId": "data-evaluation",
    "metrics": [
      [
        "tpr",
        "真正率"
      ],
      [
        "fpr",
        "假正率"
      ],
      [
        "tp",
        "真正例数"
      ],
      [
        "fp",
        "假正例数"
      ]
    ],
    "chapterId": "data-evaluation-4"
  },
  "forecast": {
    "subject": "data",
    "label": "指数平滑预测",
    "fields": [
      [
        "alpha",
        "平滑系数",
        0.05,
        1,
        0.05,
        0.3,
        ""
      ]
    ],
    "formula": "预测ₜ₊₁=αyₜ+(1−α)预测ₜ",
    "assumption": "24条固定带趋势序列，一步预测只使用过去；简单平滑存在趋势滞后。 播放按时间揭示观测与一步预测，未来点仅在最后显示。",
    "intro": "沿时间顺序预测，比较平滑与跟随变化。",
    "guide": "分别使用较小与较大的平滑系数，观察反应速度和误差。",
    "courseId": "data-timeseries",
    "metrics": [
      [
        "next",
        "下一步预测"
      ],
      [
        "mae",
        "一步预测平均绝对误差"
      ],
      [
        "alpha",
        "平滑系数"
      ]
    ],
    "chapterId": "time-evaluation"
  }
};
