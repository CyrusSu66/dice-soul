/**
 * 骰魂 Dice Soul - 敵人類別
 */

import { Enemies, generateIntent, IntentType } from '../data/enemies.js';

let enemyIdCounter = 0;

export class Enemy {
    constructor(enemyId) {
        const definition = Enemies[enemyId];
        if (!definition) {
            throw new Error(`Unknown enemy: ${enemyId}`);
        }

        this.id = ++enemyIdCounter;
        this.definition = definition;
        this.name = definition.name;
        this.sprite = definition.sprite;
        this.type = definition.type;

        // 屬性
        this.maxHp = definition.baseHp;
        this.currentHp = this.maxHp;
        this.attack = definition.baseAttack;
        this.defense = definition.defense || 0;
        this.tempDefense = 0;

        // 意圖
        this.intent = null;

        // 狀態
        this.isDead = false;
        this.statusEffects = [];

        // DOM
        this.element = null;
    }

    /**
     * 生成下一回合意圖
     */
    generateNextIntent() {
        this.intent = generateIntent(this);
        return this.intent;
    }

    /**
     * 取得攻擊力
     */
    getAttackDamage() {
        if (!this.intent || this.intent.type !== IntentType.ATTACK) {
            return 0;
        }
        return this.intent.value;
    }

    /**
     * 受到傷害
     */
    takeDamage(damage) {
        const totalDefense = this.defense + this.tempDefense;
        const actualDamage = Math.max(0, damage - totalDefense);

        this.currentHp -= actualDamage;

        if (this.currentHp <= 0) {
            this.currentHp = 0;
            this.isDead = true;
        }

        return { actualDamage, blocked: damage - actualDamage };
    }

    /**
     * 執行意圖
     */
    executeIntent() {
        const intent = this.intent;

        // 重置臨時防禦
        this.tempDefense = 0;

        if (intent.type === IntentType.DEFEND) {
            this.tempDefense = intent.value;
        }

        return intent;
    }

    /**
     * 取得 HP 百分比
     */
    getHpPercentage() {
        return (this.currentHp / this.maxHp) * 100;
    }

    /**
     * 建立 DOM 元素
     */
    createElement() {
        const div = document.createElement('div');
        div.className = 'enemy';
        div.dataset.enemyId = this.id;

        div.innerHTML = `
            <div class="enemy-sprite">${this.sprite}</div>
            <div class="enemy-name">${this.name}</div>
            <div class="enemy-hp-container">
                <div class="enemy-hp-bar" style="width: ${this.getHpPercentage()}%"></div>
            </div>
            <div class="enemy-hp-text">${this.currentHp} / ${this.maxHp}</div>
        `;

        this.element = div;
        return div;
    }

    /**
     * 更新 DOM 元素
     */
    updateElement() {
        if (!this.element) return;

        const hpBar = this.element.querySelector('.enemy-hp-bar');
        if (hpBar) {
            hpBar.style.width = `${this.getHpPercentage()}%`;
        }

        const hpText = this.element.querySelector('.enemy-hp-text');
        if (hpText) {
            hpText.textContent = `${this.currentHp} / ${this.maxHp}`;
        }

        if (this.isDead) {
            this.element.style.opacity = '0.3';
            this.element.style.filter = 'grayscale(100%)';
        }
    }

    /**
     * 更新意圖顯示
     */
    renderIntent(container) {
        if (!this.intent) {
            container.innerHTML = '';
            return;
        }

        const icon = this.intent.icon;
        const desc = this.intent.description;

        container.innerHTML = `
            <span class="intent-icon">${icon}</span>
            <span class="intent-text">敵人意圖：</span>
            <span class="intent-value">${desc}</span>
        `;
    }
}

/**
 * 建立隨機敵人
 */
export function createRandomEnemy(difficulty = 1) {
    const enemyTypes = Object.keys(Enemies);

    // 根據難度過濾
    let available = enemyTypes;
    if (difficulty <= 3) {
        available = enemyTypes.filter(id => Enemies[id].type === 'normal');
    } else if (difficulty <= 6) {
        available = enemyTypes.filter(id => Enemies[id].type !== 'boss');
    }

    const randomType = available[Math.floor(Math.random() * available.length)];
    return new Enemy(randomType);
}
