import { _decorator, Button, Label } from 'cc';
import { Path } from '../../../Common/Tea/decorators/tea.decorators';
import { PopView, TBundleName } from '../../../Common/Tea/UI/UIView';
import { PawParadeGlobalContext } from '../PawParadeGlobalContext';
const { ccclass } = _decorator;

@ccclass('PawParadeFailView')
@TBundleName("PawParade")
export class PawParadeFailView extends PopView {
    @Path('panel/stage/levelLabel', Label)
    levelLabel: Label = null;
    @Path('panel/stats/maxComboLabel', Label)
    maxComboLabel: Label = null;
    @Path('panel/stats/remainingPetsLabel', Label)
    remainingPetsLabel: Label = null;
    @Path('panel/retryBtn', Button)
    retryBtn: Button = null;
    @Path('panel/homeBtn', Button)
    homeBtn: Button = null;
    @Path('panel/levelsBtn', Button)
    levelsBtn: Button = null;

    private level: number;

    onMount(): void {
        this.retryBtn.node.on(Button.EventType.CLICK, () => {
            this.hide();
            this.trigger(PawParadeGlobalContext.EventMsg.START_GAME, this.level);
        }, this);
        this.homeBtn.node.on(Button.EventType.CLICK, () => {
            this.hide();
            this.trigger(PawParadeGlobalContext.EventMsg.GO_HOME);
        }, this);
        this.levelsBtn.node.on(Button.EventType.CLICK, () => {
            this.hide();
            this.trigger(PawParadeGlobalContext.EventMsg.GO_LEVELS);
        }, this);
    }

    onInit(level: number, maxCombo: number, remainingPets: number): void {
        this.level = level;
        this.levelLabel.string = `第 ${level} 关`;
        this.maxComboLabel.string = String(maxCombo);
        this.remainingPetsLabel.string = String(remainingPets);
    }
}
