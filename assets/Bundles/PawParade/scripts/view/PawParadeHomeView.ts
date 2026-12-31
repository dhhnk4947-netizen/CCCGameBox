import { _decorator, Button } from 'cc';
import { Path } from '../../../Common/Tea/decorators/tea.decorators';
import { FullView, TBundleName } from '../../../Common/Tea/UI/UIView';
import { PawParadeGlobalContext } from '../PawParadeGlobalContext';
import { PawParadeHelpView } from './PawParadeHelpView';
import { PawParadeSettingsView } from './PawParadeSettingsView';
import { PawParadeSkinView } from './PawParadeSkinView';
const { ccclass } = _decorator;

@ccclass('PawParadeHomeView')
@TBundleName("PawParade")
export class PawParadeHomeView extends FullView {
    @Path('startBtn', Button)
    startBtn: Button = null;
    @Path('levelsBtn', Button)
    levelsBtn: Button = null;
    @Path('lobbyBtn', Button)
    lobbyBtn: Button = null;
    @Path('skinBtn', Button)
    skinBtn: Button = null;
    @Path('helpBtn', Button)
    helpBtn: Button = null;
    @Path('settingsBtn', Button)
    settingsBtn: Button = null;

    onMount(): void {
        this.startBtn.node.on(Button.EventType.CLICK, this.onClickStartBtn, this);
        this.levelsBtn.node.on(Button.EventType.CLICK, () => this.trigger(PawParadeGlobalContext.EventMsg.GO_LEVELS), this);
        this.lobbyBtn.node.on(Button.EventType.CLICK, () => stopGame(), this);
        this.skinBtn.node.on(Button.EventType.CLICK, () => PawParadeSkinView.show(), this);
        this.helpBtn.node.on(Button.EventType.CLICK, () => PawParadeHelpView.show(), this);
        this.settingsBtn.node.on(Button.EventType.CLICK, () => PawParadeSettingsView.show(), this);
    }

    private onClickStartBtn(): void {
        this.hide();
        this.trigger(PawParadeGlobalContext.EventMsg.START_GAME, PawParadeGlobalContext.currentLevel());
    }
}
