/**
 * 骰魂 Dice Soul - 戰鬥管理器
 */

import { createStarterDice } from './Dice.js';
import { Enemy, createRandomEnemy } from './Enemy.js';
import {
    calculateDamageShare,
    calculateTotalDefense,
    calculateTotalAttack,
    predictDamageOutcome,
    executeSkillEffect
} from './DamageCalculator.js';
import { IntentType } from '../data/enemies.js';

// 戰鬥階段
export const BattlePhase = {
    PREPARE: 'prepare',    // 準備階段
    ROLL: 'roll',          // 擲骰階段
    TACTICS: 'tactics',    // 決策階段
    RESOLUTION: 'resolution', // 結算階段
    ENEMY_TURN: 'enemyTurn',  // 敵方回合
    VICTORY: 'victory',       // 勝利
    DEFEAT: 'defeat'          // 失敗
};

export class Battle {
    constructor() {
        // 戰鬥狀態
        this.phase = BattlePhase.PREPARE;
        this.round = 1;

        // 單位
        this.dice = [];
        this.enemy = null;

        // 戰場
        this.battlefield = [null, null, null]; // 3 個戰場槽

        // 日誌
        this.logs = [];

        // 回調
        this.onPhaseChange = null;
        this.onLogAdded = null;
        this.onBattleEnd = null;
        this.onUIUpdate = null;
    }

    /**
     * 初始化戰鬥
     */
    initialize(diceList = null, enemy = null) {
        this.dice = diceList || createStarterDice();
        this.enemy = enemy || createRandomEnemy(1);
        this.round = 1;
        this.battlefield = [null, null, null];
        this.logs = [];

        // 生成敵人意圖
        this.enemy.generateNextIntent();

        this.setPhase(BattlePhase.PREPARE);
        this.addLog('round', `=== 第 ${this.round} 回合開始 ===`);

        return this;
    }

    /**
     * 設定階段
     */
    setPhase(phase) {
        this.phase = phase;
        if (this.onPhaseChange) {
            this.onPhaseChange(phase);
        }
    }

    /**
     * 添加日誌
     */
    addLog(type, message) {
        const entry = { type, message, timestamp: Date.now() };
        this.logs.push(entry);
        if (this.onLogAdded) {
            this.onLogAdded(entry);
        }
    }

    /**
     * 取得存活骰子
     */
    getAliveDice() {
        return this.dice.filter(d => !d.isShattered);
    }

    /**
     * 取得可選骰子（未在戰場上且未碎裂）
     */
    getAvailableDice() {
        return this.dice.filter(d => !d.isShattered && !d.isInBattlefield);
    }

    /**
     * 取得戰場上的骰子
     */
    getBattlefieldDice() {
        return this.battlefield.filter(d => d !== null);
    }

    /**
     * 階段：擲骰
     */
    rollDice() {
        if (this.phase !== BattlePhase.PREPARE && this.phase !== BattlePhase.ROLL) {
            return false;
        }

        // 重置所有骰子狀態
        for (const dice of this.dice) {
            dice.resetTurnState();
        }
        this.battlefield = [null, null, null];

        // 擲出所有存活骰子
        const aliveDice = this.getAliveDice();
        for (const dice of aliveDice) {
            dice.roll();
        }

        this.setPhase(BattlePhase.TACTICS);
        this.addLog('info', '骰子已擲出，請選擇 3 顆出戰');

        if (this.onUIUpdate) this.onUIUpdate();

        return true;
    }

    /**
     * 放置骰子到戰場
     */
    placeDice(dice, slotIndex) {
        if (this.phase !== BattlePhase.TACTICS) return false;
        if (dice.isShattered || dice.isInBattlefield) return false;
        if (slotIndex < 0 || slotIndex > 2) return false;

        // 如果槽位已有骰子，先移除
        if (this.battlefield[slotIndex]) {
            this.removeDiceFromBattlefield(slotIndex);
        }

        // 放置
        this.battlefield[slotIndex] = dice;
        dice.isInBattlefield = true;

        if (this.onUIUpdate) this.onUIUpdate();

        return true;
    }

    /**
     * 從戰場移除骰子
     */
    removeDiceFromBattlefield(slotIndex) {
        const dice = this.battlefield[slotIndex];
        if (dice) {
            dice.isInBattlefield = false;
            this.battlefield[slotIndex] = null;
        }

        if (this.onUIUpdate) this.onUIUpdate();

        return dice;
    }

    /**
     * 檢查是否可以出戰
     */
    canConfirmBattle() {
        const placedCount = this.getBattlefieldDice().length;
        return this.phase === BattlePhase.TACTICS && placedCount === 3;
    }

    /**
     * 預覽傷害
     */
    previewDamage() {
        const battlefieldDice = this.getBattlefieldDice();
        if (battlefieldDice.length === 0) return null;

        const enemyDamage = this.enemy.getAttackDamage();
        return predictDamageOutcome(enemyDamage, battlefieldDice);
    }

    /**
     * 確認出戰並結算
     */
    async confirmBattle() {
        if (!this.canConfirmBattle()) return false;

        this.setPhase(BattlePhase.RESOLUTION);

        const battlefieldDice = this.getBattlefieldDice();

        // 1. 我方行動階段
        this.addLog('info', '--- 我方行動 ---');

        for (const dice of battlefieldDice) {
            const effects = executeSkillEffect(dice, this.dice, this.enemy);
            for (const effect of effects) {
                this.addLog(effect.type, effect.message);
            }
        }

        // 檢查敵人死亡
        if (this.enemy.isDead) {
            this.handleVictory();
            return true;
        }

        // 2. 敵方行動階段
        this.setPhase(BattlePhase.ENEMY_TURN);
        this.addLog('info', '--- 敵方行動 ---');

        const intent = this.enemy.executeIntent();

        if (intent.type === IntentType.ATTACK) {
            // 計算傷害分攤
            const totalDefense = calculateTotalDefense(battlefieldDice);
            const damageResult = calculateDamageShare(intent.value, totalDefense, 3);

            this.addLog('damage',
                `${this.enemy.name} 發動攻擊！傷害 ${intent.value}，防禦 ${totalDefense}，每顆承受 ${damageResult.damagePerDice}`
            );

            // 對每顆骰子造成傷害
            for (const dice of battlefieldDice) {
                const result = dice.takeDamage(damageResult.damagePerDice);

                if (result.absorbed > 0) {
                    this.addLog('shield', `${dice.name} 護盾吸收 ${result.absorbed} 傷害`);
                }

                if (result.actualDamage > 0) {
                    this.addLog('damage', `${dice.name} 受到 ${result.actualDamage} 傷害`);
                }

                if (result.shattered) {
                    this.addLog('shatter', `💀 ${dice.name} 碎裂了！`);
                }
            }
        } else if (intent.type === IntentType.DEFEND) {
            this.addLog('shield', `${this.enemy.name} 進入防禦狀態`);
        }

        // 檢查是否全滅
        if (this.getAliveDice().length === 0) {
            this.handleDefeat();
            return true;
        }

        // 3. 進入下一回合
        this.nextRound();

        if (this.onUIUpdate) this.onUIUpdate();

        return true;
    }

    /**
     * 進入下一回合
     */
    nextRound() {
        this.round++;

        // 重置骰子狀態
        for (const dice of this.dice) {
            dice.resetTurnState();
        }
        this.battlefield = [null, null, null];

        // 生成敵人新意圖
        this.enemy.generateNextIntent();

        this.setPhase(BattlePhase.PREPARE);
        this.addLog('round', `=== 第 ${this.round} 回合開始 ===`);

        if (this.onUIUpdate) this.onUIUpdate();
    }

    /**
     * 處理勝利
     */
    handleVictory() {
        this.setPhase(BattlePhase.VICTORY);
        this.addLog('round', '🎉 戰鬥勝利！');

        if (this.onBattleEnd) {
            this.onBattleEnd('victory', {
                rounds: this.round,
                aliveDice: this.getAliveDice().length
            });
        }
    }

    /**
     * 處理失敗
     */
    handleDefeat() {
        this.setPhase(BattlePhase.DEFEAT);
        this.addLog('round', '💀 全軍覆沒...');

        if (this.onBattleEnd) {
            this.onBattleEnd('defeat', {
                rounds: this.round
            });
        }
    }
}
