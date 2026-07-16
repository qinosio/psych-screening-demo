/*
  Fixed SDQ item configuration for the workshop demo.

  Source: user-provided PDF, "child survey 1_SDQ.pdf".
  The demo does not score these items, does not infer risk, and does not persist answers.
*/
window.SDQ_QUESTION_BANK = [
  {
    id: "sdq_1",
    subscale: "prosocial",
    text: "我尝试对别人友善，并关心他们的感受",
    options: ["不符合", "有点符合", "完全符合"],
  },
  {
    id: "sdq_2",
    subscale: "hyperactivity",
    text: "我不能安定，不能长时间保持静止",
    options: ["不符合", "有点符合", "完全符合"],
  },
  {
    id: "sdq_3",
    subscale: "emotional",
    text: "我有很多担忧",
    options: ["不符合", "有点符合", "完全符合"],
  },
  {
    id: "sdq_4",
    subscale: "peer",
    text: "其他小孩或青少年常针对或欺负我",
    options: ["不符合", "有点符合", "完全符合"],
  },
  {
    id: "sdq_5",
    subscale: "conduct",
    text: "我容易觉得很愤怒，并常发脾气",
    options: ["不符合", "有点符合", "完全符合"],
  },
];
