import { _decorator, Button, Label, Node } from 'cc';
import { Path } from '../../Common/Tea/decorators/tea.decorators';
import GameItem from '../../Common/Tea/UI/GameItem';
import { GameMapper } from '../../Common/Tea/UI/GameMapper';
import { SCREEN_TYPE } from '../../Common/Tea/UI/UIPage';
import { CartoonTipView } from '../../Common/scripts/view/CartoonTipView';
import { PawParadeGlobalContext } from './PawParadeGlobalContext';
import { PawParadeHomeView } from './view/PawParadeHomeView';
import { PawParadeLevelView } from './view/PawParadeLevelView';
import { PawParadePauseView } from './view/PawParadePauseView';
import { PawParadeResultView } from './view/PawParadeResultView';
import { PawParadeFailView } from './view/PawParadeFailView';
const { ccclass } = _decorator;
const { EventMsg } = PawParadeGlobalContext;

@ccclass('PawParade')
@GameMapper('PawParade', 'main', SCREEN_TYPE.PORTRAIT)
export class PawParade extends GameItem {
    @Path('base')
    base: Node = null;
    @Path('base/stage/levelLabel', Label)
    levelLabel: Label = null;
    @Path('base/wallet/coinLabel', Label)
    coinLabel: Label = null;
    @Path('base/combo/comboLabel', Label)
    comboLabel: Label = null;
    @Path('base/board')
    board: Node = null;
    @Path('base/board/pets')
    pets: Node = null;
    @Path('base/pauseBtn', Button)
    pauseBtn: Button = null;
    @Path('base/tools/hintBtn', Button)
    hintBtn: Button = null;
    @Path('base/tools/hintBtn/countBadge/hintCountLabel', Label)
    hintCountLabel: Label = null;
    @Path('base/tools/shuffleBtn', Button)
    shuffleBtn: Button = null;
    @Path('base/tools/shuffleBtn/countBadge/shuffleCountLabel', Label)
    shuffleCountLabel: Label = null;
    @Path('base/tools/undoBtn', Button)
    undoBtn: Button = null;
    @Path('base/tools/undoBtn/countBadge/undoCountLabel', Label)
    undoCountLabel: Label = null;

    private level: number;
    private settled = false;

    onMount(): void {
        this.pauseBtn.node.on(Button.EventType.CLICK, () => {
            if (!this.settled) PawParadePauseView.show(this.level);
        }, this);
        this.hintBtn.node.on(Button.EventType.CLICK, () => CartoonTipView.show('先点击前方没有阻挡的萌宠'), this);
        this.shuffleBtn.node.on(Button.EventType.CLICK, () => CartoonTipView.show('重排功能暂未开放'), this);
        this.undoBtn.node.on(Button.EventType.CLICK, () => CartoonTipView.show('当前没有可撤回的操作'), this);
    }

    onShow(): void {
        this.on(EventMsg.START_GAME, this.startLevel, this);
        this.on(EventMsg.GO_HOME, this.goHome, this);
        this.on(EventMsg.GO_LEVELS, this.goLevels, this);
        this.on(EventMsg.LEVEL_WON, this.showResult, this);
        this.on(EventMsg.LEVEL_FAILED, this.showFail, this);
    }

    onInit(): void {
        this.goHome();
    }

    onHide(): void {
        this.base.active = false;
        this.off(EventMsg.START_GAME, this.startLevel);
        this.off(EventMsg.GO_HOME, this.goHome);
        this.off(EventMsg.GO_LEVELS, this.goLevels);
        this.off(EventMsg.LEVEL_WON, this.showResult);
        this.off(EventMsg.LEVEL_FAILED, this.showFail);
    }

    private goHome(): void {
        this.base.active = false;
        PawParadeHomeView.resetTo();
    }

    private goLevels(): void {
        this.base.active = false;
        PawParadeLevelView.resetTo();
    }

    private startLevel(level: number): void {
        this.level = level;
        this.settled = false;
        this.levelLabel.string = `第 ${level} 关`;
        const showDirection = !this.getBool(PawParadeGlobalContext.HIDE_DIRECTION_KEY);
        this.pets.children.forEach(pet => {
            pet.getChildByName('directionArrow').active = showDirection;
        });
        this.base.active = true;
    }

    private showResult(maxCombo: number, reward: number): void {
        if (!this.base.active || this.settled) return;
        this.settled = true;
        const { progress } = PawParadeGlobalContext;
        progress.clearedLevels = Math.max(progress.clearedLevels, this.level);
        PawParadeResultView.show(this.level, maxCombo, reward);
    }

    private showFail(maxCombo: number, remainingPets: number): void {
        if (!this.base.active || this.settled) return;
        this.settled = true;
        PawParadeFailView.show(this.level, maxCombo, remainingPets);
    }
}
