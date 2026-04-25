export const DEFAULT_TAGS = [
  { uid: "tag_id_1", name: "身份证" },
  { uid: "tag_id_2", name: "护照" },
  { uid: "tag_id_3", name: "笔记本电脑" },
  { uid: "tag_id_4", name: "充电器" },
  { uid: "tag_id_5", name: "雨伞" },
  { uid: "tag_id_6", name: "水杯" },
  { uid: "tag_id_7", name: "运动外套" },
  { uid: "tag_id_8", name: "数据线" }
];

export const DEFAULT_DEVICES = [
  { name: "主书包", id: "dev_001" },
  { name: "登机箱", id: "dev_002" },
  { name: "日常背包", id: "dev_003" }
];

export const DEFAULT_SCHEDULES = [
  {
    id: "welcome_sched_001",
    title: "BagPal入住小贴士",
    type: "specific",
    date: "2026-04-01",
    time: "09:00",
    reminder: "15",
    targetTags: ["tag_id_1", "tag_id_3"],
    note: "欢迎开启 BagPal 书包管家之旅！您可以从给书包添加第一个标签开始 @_@",
    applied: true
  }
];
