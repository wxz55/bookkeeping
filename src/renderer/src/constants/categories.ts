// src/renderer/src/constants/categories.ts
import type { Category } from '../types'

export const DEFAULT_CATEGORIES: Category[] = [
  {
    name: '餐饮食品',
    icon: '🍔',
    subcategories: ['早午晚餐', '零食饮料', '水果生鲜', '外卖', '聚餐请客']
  },
  {
    name: '交通出行',
    icon: '🚗',
    subcategories: ['公共交通', '打车/网约车', '加油充电', '停车费', '火车/飞机']
  },
  {
    name: '购物消费',
    icon: '🛒',
    subcategories: ['服饰鞋包', '数码产品', '家居日用', '美妆护肤']
  },
  {
    name: '住房居家',
    icon: '🏠',
    subcategories: ['房租/月供', '水电燃气', '物业费', '维修装修']
  },
  {
    name: '娱乐休闲',
    icon: '🎮',
    subcategories: ['电影演出', '游戏充值', '旅游度假', '运动健身']
  },
  {
    name: '医疗健康',
    icon: '💊',
    subcategories: ['看病就医', '药品保健', '体检']
  },
  {
    name: '教育学习',
    icon: '📚',
    subcategories: ['课程培训', '书籍资料', '文具用品']
  },
  {
    name: '人情往来',
    icon: '🎁',
    subcategories: ['礼物红包', '孝敬父母', '捐助公益']
  },
  {
    name: '通讯订阅',
    icon: '📱',
    subcategories: ['手机话费', '宽带', '会员订阅']
  },
  {
    name: '金融保险',
    icon: '💰',
    subcategories: ['保险缴费', '手续费']
  },
  {
    name: '其他支出',
    icon: '📌',
    subcategories: ['其他']
  }
]
