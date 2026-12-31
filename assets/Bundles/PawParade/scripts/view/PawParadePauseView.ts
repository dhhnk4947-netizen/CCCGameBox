import { _decorator, Button } from 'cc';
import { Path } from '../../../Common/Tea/decorators/tea.decorators';
import { TBundleName } from '../../../Common/Tea/UI/UIView';
import { PawParadeAudioView } from '../PawParadeAudioView';
import { PawParadeGlobalContext } from '../PawParadeGlobalContext';
const { ccclass } = _decorator;

@ccclass('PawParadePauseView')
@TBundleName("PawParade")
export class PawParadePauseView extends PawParadeAudioView {
    @Path('panel/continueBtn', Button)
    continueBtn: Button = null;
    @Path('panel/homeBtn', Button)
    homeBtn: Button = null;
    @Path('panel/restartBtn', Button)
    restartBtn: Button = null;

    private level: number;

    onMount(): void {
        super.onMount();
        this.continueBtn.node.on(Button.EventType.CLICK, this.hide, this);
        this.homeBtn.node.on(Button.EventType.CLICK, this.onClickHomeBtn, this);
        this.restartBtn.node.on(Button.EventType.CLICK, this.onClickRestartBtn, this);
    }

    onInit(level: number): void {
        this.level = level;
    }

    private onClickHomeBtn(): void {
        this.hide();
        this.trigger(PawParadeGlobalContext.EventMsg.GO_HOME);
    }

    private onClickRestartBtn(): void {
        this.hide();
        this.trigger(PawParadeGlobalContext.EventMsg.START_GAME, this.level);
    }
}
