/**
 * 骰魂 Dice Soul - 敵人定義
 */

export const EnemyType = {
    NORMAL: 'normal',
    ELITE: 'elite',
    BOSS: 'boss'
};

export const IntentType = {
    ATTACK: 'attack',
    DEFEND: 'defend',
    BUFF: 'buff',
    DEBUFF: 'debuff',
    SPECIAL: 'special'
};

// 敵人定義
export const Enemies = {
    goblin: {
        id: 'goblin',
        name: '哥布林',
        sprite: '👺',
        type: EnemyType.NORMAL,
        baseHp: 25,
        baseAttack: 12,
        description: '弱小但數量眾多的生物'
    },

    skeleton: {
        id: 'skeleton',
        name: '骷髏兵',
        sprite: '💀',
        type: EnemyType.NORMAL,
        baseHp: 20,
        baseAttack: 9,
        description: '復活的亡靈戰士'
    },

    orc: {
        id: 'orc',
        name: '獸人戰士',
        sprite: '👹',
        type: EnemyType.ELITE,
        baseHp: 45,
        baseAttack: 18,
        description: '強壯的綠皮獸人'
    },

    darkKnight: {
        id: 'darkKnight',
        name: '闇騎士',
        sprite: '🖤',
        type: EnemyType.ELITE,
        baseHp: 55,
        baseAttack: 15,
        defense: 3,
        description: '墮落的騎士'
    },

    demon: {
        id: 'demon',
        name: '惡魔領主',
        sprite: '😈',
        type: EnemyType.BOSS,
        baseHp: 100,
        baseAttack: 24,
        description: '來自深淵的存在'
    }
};

// 敵人意圖生成
export function generateIntent(enemy) {
    const roll = Math.random();

    if (roll < 0.7) {
        // 70% 攻擊
        return {
            type: IntentType.ATTACK,
            value: enemy.attack,
            icon: '⚔️',
            description: `攻擊 ${enemy.attack}`
        };
    } else if (roll < 0.85) {
        // 15% 重擊
        const heavyAttack = Math.floor(enemy.attack * 1.5);
        return {
            type: IntentType.ATTACK,
            value: heavyAttack,
            icon: '💢',
            description: `重擊 ${heavyAttack}`
        };
    } else {
        // 15% 防禦
        return {
            type: IntentType.DEFEND,
            value: 3,
            icon: '🛡️',
            description: '防禦 +3'
        };
    }
}

// 取得敵人定義
export function getEnemyDefinition(enemyId) {
    return Enemies[enemyId] || null;
}
