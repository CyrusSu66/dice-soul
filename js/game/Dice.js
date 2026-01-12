/**
 * 骰魂 Dice Soul - 骰子類別
 */

import { DiceClasses, getFaceInfo } from '../data/diceTypes.js';

let diceIdCounter = 0;

export class Dice {
    constructor(classId) {
        const classInfo = DiceClasses[classId];
        if (!classInfo) {
            throw new Error(`Unknown dice class: ${classId}`);
        }

        this.id = ++diceIdCounter;
        this.classId = classId;
        this.classInfo = classInfo;
        this.name = classInfo.name;
        this.cssClass = classInfo.cssClass;

        // 屬性
        this.maxHp = classInfo.baseHp;
        this.currentHp = this.maxHp;
        this.shield = 0;

        // 骰面
        this.faces = [...classInfo.faces];
        this.currentFace = null;
        this.currentFaceIndex = -1;

        // 狀態
        this.isShattered = false;
        this.isInBattlefield = false;
        this.statusEffects = [];

        // DOM 元素引用
        this.element = null;
    }

    /**
     * 擲骰 - 隨機選擇一個骰面
     */
    roll() {
        if (this.isShattered) return null;

        this.currentFaceIndex = Math.floor(Math.random() * 6);
        this.currentFace = this.faces[this.currentFaceIndex];

        return this.getCurrentFaceInfo();
    }

    /**
     * 取得當前骰面資訊
     */
    getCurrentFaceInfo() {
        if (!this.currentFace) return null;
        return getFaceInfo(this.currentFace);
    }

    /**
     * 受到傷害
     * @param {number} damage - 傷害值
     * @returns {object} - 傷害結果
     */
    takeDamage(damage) {
        if (this.isShattered) {
            return { actualDamage: 0, absorbed: 0, shattered: false };
        }

        let actualDamage = damage;
        let absorbed = 0;

        // 先扣護盾
        if (this.shield > 0) {
            absorbed = Math.min(this.shield, damage);
            this.shield -= absorbed;
            actualDamage -= absorbed;
        }

        // 再扣血量
        this.currentHp -= actualDamage;

        // 檢查碎裂
        const shattered = this.currentHp <= 0;
        if (shattered) {
            this.currentHp = 0;
            this.shatter();
        }

        return { actualDamage, absorbed, shattered };
    }

    /**
     * 治療
     * @param {number} amount - 治療量
     * @returns {number} - 實際治療量
     */
    heal(amount) {
        if (this.isShattered) return 0;

        const before = this.currentHp;
        this.currentHp = Math.min(this.currentHp + amount, this.maxHp);
        return this.currentHp - before;
    }

    /**
     * 獲得護盾
     * @param {number} amount - 護盾值
     */
    addShield(amount) {
        if (this.isShattered) return;
        this.shield += amount;
    }

    /**
     * 碎裂
     */
    shatter() {
        this.isShattered = true;
        this.currentHp = 0;
        this.shield = 0;
    }

    /**
     * 取得 HP 百分比
     */
    getHpPercentage() {
        return (this.currentHp / this.maxHp) * 100;
    }

    /**
     * 取得 HP 狀態等級
     */
    getHpStatus() {
        const percent = this.getHpPercentage();
        if (percent <= 20) return 'critical';
        if (percent <= 40) return 'low';
        return 'normal';
    }

    /**
     * 預測受傷後是否會死亡
     * @param {number} damage - 預計傷害
     */
    wouldDie(damage) {
        const effectiveDamage = Math.max(0, damage - this.shield);
        return this.currentHp <= effectiveDamage;
    }

    /**
     * 重置回合狀態
     */
    resetTurnState() {
        this.currentFace = null;
        this.currentFaceIndex = -1;
        this.isInBattlefield = false;
    }

    /**
     * 建立 DOM 元素
     */
    createElement() {
        const faceInfo = this.getCurrentFaceInfo();

        const div = document.createElement('div');
        div.className = `dice ${this.cssClass}`;
        div.dataset.diceId = this.id;
        div.draggable = true;

        if (this.isShattered) {
            div.classList.add('shattered');
        }

        if (this.isInBattlefield) {
            div.classList.add('in-battlefield');
        }

        // HP 狀態
        const hpStatus = this.getHpStatus();
        if (hpStatus === 'critical' || hpStatus === 'low') {
            div.classList.add('damaged');
        }

        // 骰面內容
        div.innerHTML = `
            <div class="dice-face-value">
                ${faceInfo ? `${faceInfo.icon}<br>${faceInfo.name}` : '?'}
                ${faceInfo && faceInfo.value > 0 ? `<br><small>${faceInfo.value}</small>` : ''}
            </div>
            <span class="dice-class">${this.name}</span>
            <div class="dice-hp-container">
                <div class="dice-hp-bar ${hpStatus}" style="width: ${this.getHpPercentage()}%"></div>
            </div>
            <span class="dice-hp-text">${this.currentHp}/${this.maxHp}</span>
            <div class="dice-tooltip">
                <strong>${this.name}</strong><br>
                HP: ${this.currentHp}/${this.maxHp}
                ${this.shield > 0 ? `<br>護盾: ${this.shield}` : ''}
            </div>
        `;

        this.element = div;
        return div;
    }

    /**
     * 更新 DOM 元素
     */
    updateElement() {
        if (!this.element) return;

        const faceInfo = this.getCurrentFaceInfo();
        const hpStatus = this.getHpStatus();

        // 更新 class
        this.element.className = `dice ${this.cssClass}`;
        if (this.isShattered) this.element.classList.add('shattered');
        if (this.isInBattlefield) this.element.classList.add('in-battlefield');
        if (hpStatus === 'critical' || hpStatus === 'low') {
            this.element.classList.add('damaged');
        }

        // 更新骰面
        const faceValue = this.element.querySelector('.dice-face-value');
        if (faceValue) {
            faceValue.innerHTML = faceInfo
                ? `${faceInfo.icon}<br>${faceInfo.name}${faceInfo.value > 0 ? `<br><small>${faceInfo.value}</small>` : ''}`
                : '?';
        }

        // 更新 HP 條
        const hpBar = this.element.querySelector('.dice-hp-bar');
        if (hpBar) {
            hpBar.style.width = `${this.getHpPercentage()}%`;
            hpBar.className = `dice-hp-bar ${hpStatus}`;
        }

        // 更新 HP 文字
        const hpText = this.element.querySelector('.dice-hp-text');
        if (hpText) {
            hpText.textContent = `${this.currentHp}/${this.maxHp}`;
        }

        // 更新 tooltip
        const tooltip = this.element.querySelector('.dice-tooltip');
        if (tooltip) {
            tooltip.innerHTML = `
                <strong>${this.name}</strong><br>
                HP: ${this.currentHp}/${this.maxHp}
                ${this.shield > 0 ? `<br>護盾: ${this.shield}` : ''}
            `;
        }
    }
}

/**
 * 建立初始骰子隊伍
 */
export function createStarterDice() {
    return [
        new Dice('steelGuard'),
        new Dice('bloodCrystal'),
        new Dice('lightJade'),
        new Dice('elementalMage'),
        new Dice('steelGuard'),  // 額外坦克
        new Dice('bloodCrystal') // 額外輸出
    ];
}
