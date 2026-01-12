/**
 * 骰魂 Dice Soul - 傷害計算器
 */

import { FaceType } from '../data/diceTypes.js';

/**
 * 計算傷害平分
 * @param {number} totalDamage - 敵方總攻擊力
 * @param {number} totalDefense - 我方總防禦力
 * @param {number} diceCount - 戰場上骰子數量（固定為 3）
 * @returns {object} - 傷害計算結果
 */
export function calculateDamageShare(totalDamage, totalDefense, diceCount = 3) {
    // 傷害公式：(敵方攻擊力 - 我方總防禦) / 3
    const netDamage = Math.max(0, totalDamage - totalDefense);
    const damagePerDice = Math.floor(netDamage / diceCount);
    const remainder = netDamage % diceCount;

    return {
        totalDamage,
        totalDefense,
        netDamage,
        damagePerDice,
        remainder, // 餘數可選擇如何分配
        formula: `(${totalDamage} - ${totalDefense}) / ${diceCount} = ${damagePerDice}`
    };
}

/**
 * 計算戰場骰子的總防禦力
 * @param {Array<Dice>} diceList - 戰場上的骰子
 * @returns {number} - 總防禦力
 */
export function calculateTotalDefense(diceList) {
    let total = 0;

    for (const dice of diceList) {
        const faceInfo = dice.getCurrentFaceInfo();
        if (!faceInfo) continue;

        if (faceInfo.type === FaceType.DEFENSE) {
            total += faceInfo.value;
        } else if (faceInfo.type === FaceType.SHIELD) {
            // 護盾不計入防禦，而是直接加到骰子身上
        }
    }

    return total;
}

/**
 * 計算戰場骰子的總攻擊力
 * @param {Array<Dice>} diceList - 戰場上的骰子
 * @returns {number} - 總攻擊力
 */
export function calculateTotalAttack(diceList) {
    let total = 0;

    for (const dice of diceList) {
        const faceInfo = dice.getCurrentFaceInfo();
        if (!faceInfo) continue;

        switch (faceInfo.type) {
            case FaceType.ATTACK:
            case FaceType.FREEZE:
            case FaceType.BURN:
            case FaceType.LIGHTNING:
            case FaceType.LIFESTEAL:
            case FaceType.SELF_DAMAGE:
                total += faceInfo.value;
                break;
        }
    }

    return total;
}

/**
 * 預測傷害結果
 * @param {number} enemyDamage - 敵方攻擊力
 * @param {Array<Dice>} battlefieldDice - 戰場上的骰子
 * @returns {object} - 預測結果
 */
export function predictDamageOutcome(enemyDamage, battlefieldDice) {
    const totalDefense = calculateTotalDefense(battlefieldDice);
    const damageCalc = calculateDamageShare(enemyDamage, totalDefense, battlefieldDice.length || 3);

    const predictions = [];
    let deathCount = 0;

    for (const dice of battlefieldDice) {
        const wouldDie = dice.wouldDie(damageCalc.damagePerDice);
        if (wouldDie) deathCount++;

        predictions.push({
            dice,
            damage: damageCalc.damagePerDice,
            wouldDie,
            hpAfter: Math.max(0, dice.currentHp - Math.max(0, damageCalc.damagePerDice - dice.shield))
        });
    }

    return {
        ...damageCalc,
        predictions,
        deathCount,
        isSafe: deathCount === 0,
        dangerLevel: deathCount > 0 ? 'danger' : (damageCalc.damagePerDice > 5 ? 'warning' : 'safe')
    };
}

/**
 * 執行技能效果
 * @param {Dice} dice - 執行技能的骰子
 * @param {Array<Dice>} allDice - 所有骰子
 * @param {Enemy} enemy - 敵人
 * @returns {Array<object>} - 效果日誌
 */
export function executeSkillEffect(dice, allDice, enemy) {
    const faceInfo = dice.getCurrentFaceInfo();
    if (!faceInfo) return [];

    const logs = [];

    switch (faceInfo.type) {
        case FaceType.ATTACK:
            const attackDamage = faceInfo.value;
            const result = enemy.takeDamage(attackDamage);
            logs.push({
                type: 'damage',
                source: dice.name,
                target: enemy.name,
                value: result.actualDamage,
                message: `${dice.name} 對 ${enemy.name} 造成 ${result.actualDamage} 點傷害`
            });
            break;

        case FaceType.HEAL:
            // 治療最低血量的骰子
            const lowestHpDice = allDice
                .filter(d => !d.isShattered)
                .sort((a, b) => a.currentHp - b.currentHp)[0];
            if (lowestHpDice) {
                const healed = lowestHpDice.heal(faceInfo.value);
                logs.push({
                    type: 'heal',
                    source: dice.name,
                    target: lowestHpDice.name,
                    value: healed,
                    message: `${dice.name} 治療 ${lowestHpDice.name} ${healed} 點生命`
                });
            }
            break;

        case FaceType.AREA_HEAL:
            // 群體治療
            for (const target of allDice.filter(d => !d.isShattered)) {
                const healed = target.heal(faceInfo.value);
                if (healed > 0) {
                    logs.push({
                        type: 'heal',
                        source: dice.name,
                        target: target.name,
                        value: healed,
                        message: `${dice.name} 群補 ${target.name} ${healed} 點`
                    });
                }
            }
            break;

        case FaceType.SHIELD:
            dice.addShield(faceInfo.value);
            logs.push({
                type: 'shield',
                source: dice.name,
                target: dice.name,
                value: faceInfo.value,
                message: `${dice.name} 獲得 ${faceInfo.value} 點護盾`
            });
            break;

        case FaceType.DEFENSE:
            logs.push({
                type: 'shield',
                source: dice.name,
                value: faceInfo.value,
                message: `${dice.name} 提供 ${faceInfo.value} 點防禦`
            });
            break;

        case FaceType.LIFESTEAL:
            const lifestealDamage = faceInfo.value;
            const lsResult = enemy.takeDamage(lifestealDamage);
            dice.heal(lifestealDamage);
            logs.push({
                type: 'damage',
                source: dice.name,
                target: enemy.name,
                value: lsResult.actualDamage,
                message: `${dice.name} 吸血攻擊造成 ${lsResult.actualDamage} 傷害並回復生命`
            });
            break;

        case FaceType.SELF_DAMAGE:
            const sdDamage = faceInfo.value;
            const sdSelf = faceInfo.selfDamage || 3;
            enemy.takeDamage(sdDamage);
            dice.takeDamage(sdSelf);
            logs.push({
                type: 'damage',
                source: dice.name,
                target: enemy.name,
                value: sdDamage,
                message: `${dice.name} 自殘攻擊造成 ${sdDamage} 傷害，自身受到 ${sdSelf} 傷害`
            });
            break;

        case FaceType.FREEZE:
        case FaceType.BURN:
        case FaceType.LIGHTNING:
            const elemDamage = faceInfo.value;
            const elemResult = enemy.takeDamage(elemDamage);
            logs.push({
                type: 'damage',
                source: dice.name,
                target: enemy.name,
                value: elemResult.actualDamage,
                message: `${dice.name} ${faceInfo.name} ${enemy.name}，造成 ${elemResult.actualDamage} 點傷害`
            });
            break;

        case FaceType.STUN:
            // 暈眩效果：敵人下回合不行動（簡化處理）
            logs.push({
                type: 'debuff',
                source: dice.name,
                target: enemy.name,
                message: `${dice.name} 使 ${enemy.name} 暈眩！`
            });
            break;

        case FaceType.TAUNT:
            logs.push({
                type: 'buff',
                source: dice.name,
                message: `${dice.name} 發動嘲諷！`
            });
            break;

        case FaceType.COUNTER:
            logs.push({
                type: 'buff',
                source: dice.name,
                value: faceInfo.value,
                message: `${dice.name} 進入反擊姿態`
            });
            break;

        case FaceType.BERSERK:
            logs.push({
                type: 'buff',
                source: dice.name,
                message: `${dice.name} 進入狂暴狀態！`
            });
            break;

        case FaceType.PURIFY:
            logs.push({
                type: 'buff',
                source: dice.name,
                message: `${dice.name} 淨化負面效果`
            });
            break;

        case FaceType.BLESS:
            logs.push({
                type: 'buff',
                source: dice.name,
                message: `${dice.name} 施放祝福`
            });
            break;
    }

    return logs;
}
