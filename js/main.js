/**
 * 骰魂 Dice Soul - 主入口
 * 
 * 核心機制：
 * - 擲 6 選 3：玩家擲出 6 顆骰子，選擇 3 顆出戰
 * - 傷害平分：敵方傷害扣除防禦後，由 3 顆骰子平均分攤
 * - 骰子即角色：每顆骰子有獨立 HP，碎裂後無法使用
 */

import { BattleUI } from './ui/BattleUI.js';

// 等待 DOM 載入
document.addEventListener('DOMContentLoaded', () => {
    console.log('🎲 骰魂 Dice Soul - 初始化中...');

    // 建立戰鬥 UI
    const battleUI = new BattleUI();
    battleUI.initialize();

    console.log('✅ 遊戲已就緒！');
    console.log('操作說明：');
    console.log('1. 點擊「擲骰」擲出所有骰子');
    console.log('2. 拖曳或點擊骰子放入戰場槽（需選 3 顆）');
    console.log('3. 點擊「出戰」進行結算');
});
