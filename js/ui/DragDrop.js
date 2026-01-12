/**
 * 骰魂 Dice Soul - 拖曳系統
 */

export class DragDropManager {
    constructor() {
        this.draggedDice = null;
        this.draggedElement = null;
        this.placeholders = [];

        // 綁定事件處理器
        this.handleDragStart = this.handleDragStart.bind(this);
        this.handleDragEnd = this.handleDragEnd.bind(this);
        this.handleDragOver = this.handleDragOver.bind(this);
        this.handleDragLeave = this.handleDragLeave.bind(this);
        this.handleDrop = this.handleDrop.bind(this);
        this.handleClick = this.handleClick.bind(this);

        // 回調
        this.onDicePlaced = null;
        this.onDiceRemoved = null;
        this.onDiceSelected = null;
    }

    /**
     * 初始化
     */
    initialize(handContainer, battlefieldSlots) {
        this.handContainer = handContainer;
        this.battlefieldSlots = battlefieldSlots;

        // 設定戰場槽事件
        this.battlefieldSlots.forEach((slot, index) => {
            slot.addEventListener('dragover', this.handleDragOver);
            slot.addEventListener('dragleave', this.handleDragLeave);
            slot.addEventListener('drop', (e) => this.handleDrop(e, index));
            slot.addEventListener('click', (e) => this.handleSlotClick(e, index));
        });
    }

    /**
     * 綁定骰子事件
     */
    bindDiceEvents(diceElement, dice) {
        diceElement.addEventListener('dragstart', (e) => this.handleDragStart(e, dice));
        diceElement.addEventListener('dragend', this.handleDragEnd);
        diceElement.addEventListener('click', (e) => this.handleClick(e, dice));
    }

    /**
     * 拖曳開始
     */
    handleDragStart(e, dice) {
        if (dice.isShattered || dice.isInBattlefield) {
            e.preventDefault();
            return;
        }

        this.draggedDice = dice;
        this.draggedElement = e.target;

        e.target.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', dice.id);

        // 高亮戰場槽
        this.battlefieldSlots.forEach(slot => {
            if (!slot.classList.contains('occupied')) {
                slot.classList.add('available');
            }
        });
    }

    /**
     * 拖曳結束
     */
    handleDragEnd(e) {
        e.target.classList.remove('dragging');

        // 移除高亮
        this.battlefieldSlots.forEach(slot => {
            slot.classList.remove('available', 'drag-over');
        });

        this.draggedDice = null;
        this.draggedElement = null;
    }

    /**
     * 拖曳經過
     */
    handleDragOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        e.currentTarget.classList.add('drag-over');
    }

    /**
     * 拖曳離開
     */
    handleDragLeave(e) {
        e.currentTarget.classList.remove('drag-over');
    }

    /**
     * 放下
     */
    handleDrop(e, slotIndex) {
        e.preventDefault();
        e.currentTarget.classList.remove('drag-over');

        if (this.draggedDice && this.onDicePlaced) {
            this.onDicePlaced(this.draggedDice, slotIndex);
        }
    }

    /**
     * 點擊骰子（選擇/取消選擇）
     */
    handleClick(e, dice) {
        if (dice.isShattered) return;

        if (dice.isInBattlefield) {
            // 點擊戰場上的骰子 - 移回手牌
            if (this.onDiceRemoved) {
                this.onDiceRemoved(dice);
            }
        } else {
            // 點擊手牌骰子 - 選擇或放入空槽
            if (this.onDiceSelected) {
                this.onDiceSelected(dice);
            }
        }
    }

    /**
     * 點擊戰場槽
     */
    handleSlotClick(e, slotIndex) {
        // 如果有選中的骰子，放入此槽
        const selectedDice = document.querySelector('.dice.selected:not(.in-battlefield)');
        if (selectedDice && this.onDicePlaced) {
            const diceId = parseInt(selectedDice.dataset.diceId);
            // 需要從外部取得骰子對象
        }
    }

    /**
     * 清理
     */
    destroy() {
        this.battlefieldSlots.forEach(slot => {
            slot.removeEventListener('dragover', this.handleDragOver);
            slot.removeEventListener('dragleave', this.handleDragLeave);
        });
    }
}
