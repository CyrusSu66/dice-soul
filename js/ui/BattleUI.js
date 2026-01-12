/**
 * 骰魂 Dice Soul - 戰鬥 UI 控制器
 */

import { Battle, BattlePhase } from '../game/Battle.js';
import { DragDropManager } from './DragDrop.js';

export class BattleUI {
    constructor() {
        this.battle = new Battle();
        this.dragDrop = new DragDropManager();

        // DOM 元素
        this.elements = {};

        // 選中的骰子（點擊模式用）
        this.selectedDice = null;
    }

    /**
     * 初始化 UI
     */
    initialize() {
        // 取得 DOM 元素
        this.elements = {
            roundNumber: document.getElementById('round-number'),
            enemyContainer: document.getElementById('enemy-container'),
            enemyIntent: document.getElementById('enemy-intent'),
            battlefieldSlots: document.querySelectorAll('.battle-slot'),
            damagePreview: document.getElementById('damage-preview'),
            diceHand: document.getElementById('dice-hand'),
            logContent: document.getElementById('log-content'),
            btnRoll: document.getElementById('btn-roll'),
            btnConfirm: document.getElementById('btn-confirm'),
            gameOverOverlay: document.getElementById('game-over-overlay'),
            gameResultTitle: document.getElementById('game-result-title'),
            gameResultMessage: document.getElementById('game-result-message'),
            btnRestart: document.getElementById('btn-restart')
        };

        // 初始化拖放
        this.dragDrop.initialize(
            this.elements.diceHand,
            Array.from(this.elements.battlefieldSlots)
        );

        // 設定拖放回調
        this.dragDrop.onDicePlaced = (dice, slotIndex) => {
            this.battle.placeDice(dice, slotIndex);
            this.clearSelection();
            this.render();
        };

        this.dragDrop.onDiceRemoved = (dice) => {
            // 找到骰子所在的槽位
            const slotIndex = this.battle.battlefield.indexOf(dice);
            if (slotIndex !== -1) {
                this.battle.removeDiceFromBattlefield(slotIndex);
            }
            this.render();
        };

        this.dragDrop.onDiceSelected = (dice) => {
            this.handleDiceClick(dice);
        };

        // 設定戰鬥回調
        this.battle.onPhaseChange = (phase) => this.handlePhaseChange(phase);
        this.battle.onLogAdded = (entry) => this.addLogEntry(entry);
        this.battle.onBattleEnd = (result, data) => this.handleBattleEnd(result, data);
        this.battle.onUIUpdate = () => this.render();

        // 綁定按鈕事件
        this.elements.btnRoll.addEventListener('click', () => this.handleRollClick());
        this.elements.btnConfirm.addEventListener('click', () => this.handleConfirmClick());
        this.elements.btnRestart.addEventListener('click', () => this.restartBattle());

        // 戰場槽點擊事件
        this.elements.battlefieldSlots.forEach((slot, index) => {
            slot.addEventListener('click', () => this.handleSlotClick(index));
        });

        // 開始戰鬥
        this.startBattle();
    }

    /**
     * 開始戰鬥
     */
    startBattle() {
        this.battle.initialize();
        this.render();
    }

    /**
     * 重新開始
     */
    restartBattle() {
        this.elements.gameOverOverlay.style.display = 'none';
        this.elements.logContent.innerHTML = '';
        this.startBattle();
    }

    /**
     * 處理擲骰按鈕
     */
    handleRollClick() {
        // 先清空手牌區，準備動畫
        this.elements.diceHand.innerHTML = '';
        this.elements.diceHand.classList.add('rolling-state');
        
        // 執行擲骰邏輯
        this.battle.rollDice();
        
        // 依序添加骰子並播放動畫
        this.battle.dice.forEach((dice, index) => {
            setTimeout(() => {
                const element = dice.createElement();
                element.style.opacity = '0';
                this.dragDrop.bindDiceEvents(element, dice);
                this.elements.diceHand.appendChild(element);
                
                // 觸發出現動畫
                requestAnimationFrame(() => {
                    element.style.opacity = '1';
                    element.classList.add('rolling');
                    
                    // 動畫結束後移除 class
                    setTimeout(() => {
                        element.classList.remove('rolling');
                        element.classList.add('rolled');
                        setTimeout(() => element.classList.remove('rolled'), 300);
                    }, 800);
                });
            }, index * 120); // 每顆骰子間隔 120ms 出現
        });
        
        // 動畫全部結束後移除手牌區發光效果
        setTimeout(() => {
            this.elements.diceHand.classList.remove('rolling-state');
        }, this.battle.dice.length * 120 + 1000);
        
        this.renderRoundInfo();
        this.renderEnemy();
        this.renderBattlefield();
        this.renderDamagePreview();
        this.updateButtonStates();
    }

    /**
     * 處理確認出戰按鈕
     */
    async handleConfirmClick() {
        if (!this.battle.canConfirmBattle()) return;

        this.elements.btnConfirm.disabled = true;

        // 敵人攻擊動畫
        const enemyEl = this.elements.enemyContainer.querySelector('.enemy');
        if (enemyEl) {
            enemyEl.classList.add('attacking');
            setTimeout(() => enemyEl.classList.remove('attacking'), 500);
        }

        await this.battle.confirmBattle();
        this.render();
    }

    /**
     * 處理骰子點擊
     */
    handleDiceClick(dice) {
        if (dice.isShattered || dice.isInBattlefield) return;

        if (this.selectedDice === dice) {
            // 取消選擇
            this.clearSelection();
        } else {
            // 選擇新骰子
            this.clearSelection();
            this.selectedDice = dice;
            if (dice.element) {
                dice.element.classList.add('selected');
            }
        }
    }

    /**
     * 處理戰場槽點擊
     */
    handleSlotClick(slotIndex) {
        // 如果槽位有骰子，移除它
        if (this.battle.battlefield[slotIndex]) {
            this.battle.removeDiceFromBattlefield(slotIndex);
            this.render();
            return;
        }

        // 如果有選中的骰子，放入槽位
        if (this.selectedDice) {
            this.battle.placeDice(this.selectedDice, slotIndex);
            this.clearSelection();
            this.render();
        }
    }

    /**
     * 清除選擇
     */
    clearSelection() {
        if (this.selectedDice && this.selectedDice.element) {
            this.selectedDice.element.classList.remove('selected');
        }
        this.selectedDice = null;
    }

    /**
     * 處理階段變化
     */
    handlePhaseChange(phase) {
        // 更新按鈕狀態
        switch (phase) {
            case BattlePhase.PREPARE:
                this.elements.btnRoll.disabled = false;
                this.elements.btnConfirm.disabled = true;
                break;
            case BattlePhase.TACTICS:
                this.elements.btnRoll.disabled = true;
                break;
            case BattlePhase.RESOLUTION:
            case BattlePhase.ENEMY_TURN:
                this.elements.btnRoll.disabled = true;
                this.elements.btnConfirm.disabled = true;
                break;
        }
    }

    /**
     * 處理戰鬥結束
     */
    handleBattleEnd(result, data) {
        this.elements.gameOverOverlay.style.display = 'flex';

        if (result === 'victory') {
            this.elements.gameResultTitle.textContent = '🎉 戰鬥勝利！';
            this.elements.gameResultTitle.style.color = 'var(--color-success)';
            this.elements.gameResultMessage.textContent =
                `用了 ${data.rounds} 回合擊敗敵人，${data.aliveDice} 顆骰子存活`;
        } else {
            this.elements.gameResultTitle.textContent = '💀 戰敗...';
            this.elements.gameResultTitle.style.color = 'var(--color-danger)';
            this.elements.gameResultMessage.textContent =
                `在第 ${data.rounds} 回合全軍覆沒`;
        }
    }

    /**
     * 添加日誌條目
     */
    addLogEntry(entry) {
        const div = document.createElement('div');
        div.className = `log-entry ${entry.type}`;
        div.textContent = entry.message;

        this.elements.logContent.appendChild(div);
        this.elements.logContent.scrollTop = this.elements.logContent.scrollHeight;
    }

    /**
     * 渲染整個 UI
     */
    render() {
        this.renderRoundInfo();
        this.renderEnemy();
        this.renderDiceHand();
        this.renderBattlefield();
        this.renderDamagePreview();
        this.updateButtonStates();
    }

    /**
     * 渲染回合資訊
     */
    renderRoundInfo() {
        this.elements.roundNumber.textContent = this.battle.round;
    }

    /**
     * 渲染敵人
     */
    renderEnemy() {
        const enemy = this.battle.enemy;
        if (!enemy) return;

        this.elements.enemyContainer.innerHTML = '';
        const enemyEl = enemy.createElement();
        this.elements.enemyContainer.appendChild(enemyEl);

        enemy.renderIntent(this.elements.enemyIntent);
    }

    /**
     * 渲染手牌區骰子
     */
    renderDiceHand() {
        this.elements.diceHand.innerHTML = '';

        for (const dice of this.battle.dice) {
            const element = dice.createElement();
            this.dragDrop.bindDiceEvents(element, dice);
            this.elements.diceHand.appendChild(element);
        }
    }

    /**
     * 渲染戰場
     */
    renderBattlefield() {
        this.elements.battlefieldSlots.forEach((slot, index) => {
            const dice = this.battle.battlefield[index];

            // 清空槽位內容（保留 placeholder）
            const placeholder = slot.querySelector('.slot-placeholder');
            slot.innerHTML = '';

            if (dice) {
                slot.classList.add('occupied');
                const element = dice.createElement();
                element.classList.remove('in-battlefield'); // 移除淡化效果
                slot.appendChild(element);

                // 點擊戰場骰子移回手牌
                element.addEventListener('click', () => {
                    this.battle.removeDiceFromBattlefield(index);
                    this.render();
                });
            } else {
                slot.classList.remove('occupied');
                const newPlaceholder = document.createElement('div');
                newPlaceholder.className = 'slot-placeholder';
                newPlaceholder.textContent = '拖曳或點擊骰子';
                slot.appendChild(newPlaceholder);
            }
        });
    }

    /**
     * 渲染傷害預覽
     */
    renderDamagePreview() {
        const preview = this.battle.previewDamage();

        if (!preview || this.battle.phase !== BattlePhase.TACTICS) {
            this.elements.damagePreview.innerHTML = '';
            return;
        }

        const battlefieldDice = this.battle.getBattlefieldDice();
        if (battlefieldDice.length === 0) {
            this.elements.damagePreview.innerHTML = '';
            return;
        }

        // 建立預覽內容
        let deathWarnings = '';
        for (const pred of preview.predictions) {
            if (pred.wouldDie) {
                deathWarnings += `<span class="text-danger">⚠️ ${pred.dice.name} 將會碎裂！</span><br>`;
            }
        }

        this.elements.damagePreview.innerHTML = `
            <div class="damage-preview-content">
                <span class="damage-formula">${preview.formula}</span>
                <span class="damage-result ${preview.dangerLevel}">
                    每顆承受 ${preview.damagePerDice} 傷害
                </span>
            </div>
            ${deathWarnings ? `<div style="margin-top: 8px">${deathWarnings}</div>` : ''}
        `;

        // 在骰子上顯示死亡警告
        for (const pred of preview.predictions) {
            if (pred.wouldDie && pred.dice.element) {
                // 添加警告
                let warning = pred.dice.element.querySelector('.dice-death-warning');
                if (!warning) {
                    warning = document.createElement('div');
                    warning.className = 'dice-death-warning';
                    warning.textContent = '💀';
                    pred.dice.element.appendChild(warning);
                }
            }
        }
    }

    /**
     * 更新按鈕狀態
     */
    updateButtonStates() {
        // 擲骰按鈕
        this.elements.btnRoll.disabled =
            this.battle.phase !== BattlePhase.PREPARE;

        // 出戰按鈕
        this.elements.btnConfirm.disabled = !this.battle.canConfirmBattle();
    }
}
