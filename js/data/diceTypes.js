/**
 * 骰魂 Dice Soul - 骰子職業與技能定義
 */

// 骰面技能類型
export const FaceType = {
    ATTACK: 'attack',
    DEFENSE: 'defense',
    HEAL: 'heal',
    AREA_HEAL: 'areaHeal',
    SHIELD: 'shield',
    TAUNT: 'taunt',
    COUNTER: 'counter',
    LIFESTEAL: 'lifesteal',
    BERSERK: 'berserk',
    SELF_DAMAGE: 'selfDamage',
    FREEZE: 'freeze',
    BURN: 'burn',
    LIGHTNING: 'lightning',
    STUN: 'stun',
    PURIFY: 'purify',
    BLESS: 'bless',
    MISS: 'miss'
};

// 骰面技能定義
export const FaceDefinitions = {
    // 攻擊類
    attack1: { type: FaceType.ATTACK, value: 1, name: '攻擊', icon: '⚔️' },
    attack2: { type: FaceType.ATTACK, value: 2, name: '攻擊', icon: '⚔️' },
    attack3: { type: FaceType.ATTACK, value: 3, name: '攻擊', icon: '⚔️' },
    attack4: { type: FaceType.ATTACK, value: 4, name: '強攻', icon: '🗡️' },
    attack5: { type: FaceType.ATTACK, value: 5, name: '猛攻', icon: '🗡️' },
    attack6: { type: FaceType.ATTACK, value: 6, name: '致命一擊', icon: '💀' },
    
    // 防禦類
    defense1: { type: FaceType.DEFENSE, value: 1, name: '防禦', icon: '🛡️' },
    defense2: { type: FaceType.DEFENSE, value: 2, name: '防禦', icon: '🛡️' },
    defense3: { type: FaceType.DEFENSE, value: 3, name: '堅守', icon: '🛡️' },
    
    // 治療類
    heal3: { type: FaceType.HEAL, value: 3, name: '治療', icon: '💚' },
    heal5: { type: FaceType.HEAL, value: 5, name: '大治療', icon: '💖' },
    areaHeal2: { type: FaceType.AREA_HEAL, value: 2, name: '群補', icon: '✨' },
    
    // 護盾類
    shield2: { type: FaceType.SHIELD, value: 2, name: '護盾', icon: '🔰' },
    shield3: { type: FaceType.SHIELD, value: 3, name: '強盾', icon: '🔰' },
    
    // 特殊能力
    taunt: { type: FaceType.TAUNT, value: 0, name: '嘲諷', icon: '😤' },
    counter: { type: FaceType.COUNTER, value: 2, name: '反擊', icon: '↩️' },
    lifesteal2: { type: FaceType.LIFESTEAL, value: 2, name: '吸血', icon: '🩸' },
    berserk: { type: FaceType.BERSERK, value: 0, name: '狂暴', icon: '💢' },
    selfDamageAttack5: { type: FaceType.SELF_DAMAGE, value: 5, selfDamage: 3, name: '自殘攻擊', icon: '🔥' },
    
    // 元素類
    freeze4: { type: FaceType.FREEZE, value: 4, name: '冰凍', icon: '❄️' },
    burn5: { type: FaceType.BURN, value: 5, name: '火焰', icon: '🔥' },
    lightning3: { type: FaceType.LIGHTNING, value: 3, name: '雷擊', icon: '⚡' },
    magicBurst6: { type: FaceType.ATTACK, value: 6, name: '魔力爆發', icon: '💥' },
    stun: { type: FaceType.STUN, value: 0, name: '暈眩', icon: '💫' },
    
    // 輔助類
    purify: { type: FaceType.PURIFY, value: 0, name: '淨化', icon: '🌟' },
    bless: { type: FaceType.BLESS, value: 0, name: '祝福', icon: '🙏' },
    
    // 負面
    miss: { type: FaceType.MISS, value: 0, name: '失誤', icon: '💨' }
};

// 骰子職業定義
export const DiceClasses = {
    steelGuard: {
        id: 'steelGuard',
        name: '鋼鐵衛士',
        nameEn: 'Steel Guard',
        description: '傷害承擔者。專門被選上場保護殘血隊友。',
        material: '銀灰色金屬',
        cssClass: 'steel-guard',
        baseHp: 30,
        faces: ['defense3', 'defense2', 'attack2', 'taunt', 'counter', 'defense1']
    },
    
    bloodCrystal: {
        id: 'bloodCrystal',
        name: '血晶狂戰',
        nameEn: 'Blood Crystal',
        description: '風險輸出。用血量換取爆發傷害。',
        material: '深紅色水晶',
        cssClass: 'blood-crystal',
        baseHp: 22,
        faces: ['attack4', 'attack3', 'lifesteal2', 'berserk', 'attack2', 'selfDamageAttack5']
    },
    
    lightJade: {
        id: 'lightJade',
        name: '光玉牧師',
        nameEn: 'Light Jade',
        description: '維護者。需小心保護，避免被一擊碎裂。',
        material: '白色大理石',
        cssClass: 'light-jade',
        baseHp: 15,
        faces: ['heal5', 'areaHeal2', 'shield2', 'purify', 'heal3', 'bless']
    },
    
    elementalMage: {
        id: 'elementalMage',
        name: '元素法師',
        nameEn: 'Elemental Mage',
        description: '玻璃大砲。擁有最強效果但最怕受傷。',
        material: '藍紫色寶石',
        cssClass: 'elemental-mage',
        baseHp: 12,
        faces: ['freeze4', 'burn5', 'lightning3', 'stun', 'magicBurst6', 'attack2']
    }
};

// 取得骰面資訊
export function getFaceInfo(faceId) {
    return FaceDefinitions[faceId] || { type: FaceType.MISS, value: 0, name: '未知', icon: '❓' };
}

// 取得職業資訊
export function getClassInfo(classId) {
    return DiceClasses[classId] || null;
}
