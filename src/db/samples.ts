import type { PhotoPart } from "./schema";

/**
 * 範例內容：僅用來讓系統開箱即可操作體驗，正式活動前可在管理後台一鍵刪除。
 * 圖片皆為 AI 生成的虛構人物，並非真實同學。
 */

export const SAMPLE_STAGE1: { imageUrl: string; label: string }[] = [
  { imageUrl: "/samples/pose-1.jpg", label: "範例動作｜指向前方、另一手叉腰" },
  { imageUrl: "/samples/pose-2.jpg", label: "範例動作｜雙手高舉成 V 字" },
  { imageUrl: "/samples/pose-3.jpg", label: "範例動作｜雙手比愛心、單腳站立" },
  { imageUrl: "/samples/pose-4.jpg", label: "範例動作｜超級英雄落地姿勢" },
];

export const SAMPLE_STAGE2: { word: string; category: string }[] = [
  { word: "聖誕樹", category: "聖誕" },
  { word: "聖誕老人", category: "聖誕" },
  { word: "雪人", category: "聖誕" },
  { word: "薑餅人", category: "聖誕" },
  { word: "聖誕襪", category: "聖誕" },
  { word: "禮物", category: "聖誕" },
  { word: "雪橇", category: "聖誕" },
  { word: "鈴鐺", category: "聖誕" },
  { word: "聖誕帽", category: "聖誕" },
  { word: "星星", category: "聖誕" },
  { word: "拐杖糖", category: "聖誕" },
  { word: "聖誕花圈", category: "聖誕" },
  { word: "聖誕燈串", category: "聖誕" },
  { word: "薑餅屋", category: "聖誕" },
  { word: "聖誕卡片", category: "聖誕" },
  { word: "雪花", category: "聖誕" },
  { word: "壁爐", category: "聖誕" },
  { word: "貓", category: "動物" },
  { word: "狗", category: "動物" },
  { word: "兔子", category: "動物" },
  { word: "大象", category: "動物" },
  { word: "企鵝", category: "動物" },
  { word: "長頸鹿", category: "動物" },
  { word: "漢堡", category: "食物" },
  { word: "冰淇淋", category: "食物" },
  { word: "披薩", category: "食物" },
  { word: "蘋果派", category: "食物" },
  { word: "熱可可", category: "食物" },
  { word: "棉花糖", category: "食物" },
  { word: "飛機", category: "交通" },
  { word: "腳踏車", category: "交通" },
  { word: "火箭", category: "交通" },
  { word: "熱氣球", category: "交通" },
  { word: "船", category: "交通" },
  { word: "雨傘", category: "物品" },
  { word: "眼鏡", category: "物品" },
  { word: "手錶", category: "物品" },
  { word: "吉他", category: "物品" },
  { word: "蠟燭", category: "物品" },
  { word: "鑰匙", category: "物品" },
  { word: "太陽", category: "自然" },
  { word: "月亮", category: "自然" },
  { word: "彩虹", category: "自然" },
  { word: "火山", category: "自然" },
  { word: "游泳", category: "動作" },
  { word: "釣魚", category: "動作" },
];

export const SAMPLE_STAGE3: {
  imageUrl: string;
  fullImageUrl: string;
  part: PhotoPart;
  partLabel: string;
  answer: string;
}[] = [
  {
    imageUrl: "/samples/crop-eyes-1.jpg",
    fullImageUrl: "/samples/face-1.jpg",
    part: "eyes",
    partLabel: "",
    answer: "範例同學 A",
  },
  {
    imageUrl: "/samples/crop-nose-2.jpg",
    fullImageUrl: "/samples/face-2.jpg",
    part: "nose",
    partLabel: "",
    answer: "範例同學 B",
  },
  {
    imageUrl: "/samples/crop-mouth-3.jpg",
    fullImageUrl: "/samples/face-3.jpg",
    part: "mouth",
    partLabel: "",
    answer: "範例同學 C",
  },
];

export const SAMPLE_STAGE4: {
  emoji: string;
  lyric: string;
  title: string;
  artist?: string;
  category: string;
  difficulty: 1 | 2 | 3;
}[] = [
  { emoji: "⭐🌟", lyric: "一閃一閃亮晶晶，滿天都是小星星", title: "小星星", category: "兒歌", difficulty: 1 },
  { emoji: "🐝🌸", lyric: "嗡嗡嗡，嗡嗡嗡，大家一起去做工", title: "小蜜蜂", category: "兒歌", difficulty: 1 },
  { emoji: "🐯🐯", lyric: "一隻沒有耳朵，一隻沒有尾巴，真奇怪", title: "兩隻老虎", category: "兒歌", difficulty: 1 },
  { emoji: "🎂🎉", lyric: "祝你生日快樂，祝你生日快樂", title: "生日快樂歌", category: "兒歌", difficulty: 1 },
  { emoji: "🐌🐦", lyric: "阿門阿前一棵葡萄樹，阿嫩阿嫩綠地剛發芽", title: "蝸牛與黃鸝鳥", category: "兒歌", difficulty: 1 },
  { emoji: "🌼🌿", lyric: "好一朵美麗的茉莉花，芬芳美麗滿枝椏", title: "茉莉花", category: "兒歌", difficulty: 2 },
  { emoji: "🚂💨", lyric: "火車快飛，火車快飛，穿過了高山", title: "火車快飛", category: "兒歌", difficulty: 2 },
  { emoji: "🔔🛷", lyric: "衝破大風雪，我們坐在雪橇上", title: "鈴兒響叮噹", artist: "Jingle Bells", category: "聖誕", difficulty: 1 },
  { emoji: "🎄🎁", lyric: "We wish you a merry Christmas", title: "我們祝你聖誕快樂", category: "聖誕", difficulty: 1 },
  { emoji: "🌙⭐", lyric: "平安夜，聖善夜，萬暗中，光華射", title: "平安夜", category: "聖誕", difficulty: 2 },
  { emoji: "🌕💗", lyric: "你問我愛你有幾分，我愛你有幾分", title: "月亮代表我的心", artist: "鄧麗君", category: "經典", difficulty: 3 },
  { emoji: "🍯😊", lyric: "甜蜜蜜，你笑得甜蜜蜜，好像花兒開在春風裡", title: "甜蜜蜜", artist: "鄧麗君", category: "經典", difficulty: 3 },
  { emoji: "🎒🐞", lyric: "池塘邊的榕樹上，知了在聲聲叫著夏天", title: "童年", artist: "羅大佑", category: "經典", difficulty: 3 },
  { emoji: "🏔️☁️", lyric: "跑馬溜溜的山上，一朵溜溜的雲喲", title: "康定情歌", category: "經典", difficulty: 2 },
];
