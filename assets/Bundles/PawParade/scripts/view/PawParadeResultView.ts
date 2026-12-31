import { _decorator, Button, Label } from 'cc';
import { Path } from '../../../Common/Tea/decorators/tea.decorators';
import { PopView, TBundleName } from '../../../Common/Tea/UI/UIView';
import { PawParadeGlobalContext } from '../PawParadeGlobalContext';
const { ccclass } = _decorator;

@ccclass('PawParadeResultView')
@TBundleName("PawParade")
export class PawParadeResultView extends PopView {
    @Path('panel/stage/levelLabel', Label)
    levelLabel: Label = null;
    @Path('panel/stats/maxComboLabel', Label)
    maxComboLabel: Label = null;
    @Path('panel/stats/rewardLabel', Label)
    rewardLabel: Label = null;
    @Path('panel/nextLevelBtn', Button)
    nextLevelBtn: Button = null;
    @Path('panel/homeBtn', Button)
    homeBtn: Button = null;
    @Path('panel/restartBtn', Button)
    restartBtn: Button = null;

    private level: number;

    onMount(): void {
        this.nextLevelBtn.node.on(Button.EventType.CLICK, () => this.startLevel(this.level + 1), this);
        this.restartBtn.node.on(Button.EventType.CLICK, () => this.startLevel(this.level), this);
        this.homeBtn.node.on(Button.EventType.CLICK, () => {
            this.hide();
            this.trigger(PawParadeGlobalContext.EventMsg.GO_HOME);
        }, this);
    }

    onInit(level: number, maxCombo: number, reward: number): void {
        this.level = level;
        this.levelLabel.string = `第 ${level} 关`;
        this.maxComboLabel.string = String(maxCombo);
        this.rewardLabel.string = `+${reward}`;
        this.nextLevelBtn.interactable = level < PawParadeGlobalContext.LEVEL_COUNT;
    }

    private startLevel(level: number): void {
        if (level > PawParadeGlobalContext.LEVEL_COUNT) return;
        this.hide();
        this.trigger(PawParadeGlobalContext.EventMsg.START_GAME, level);
    }
}
