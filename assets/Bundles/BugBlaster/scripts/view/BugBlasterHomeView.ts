import { _decorator, Button, Node, Sprite } from 'cc';
import { FullView, TBundleName } from '../../../Common/Tea/UI/UIView';
import { Path } from '../../../Common/Tea/decorators/tea.decorators';
import { BugBlasterSelectLevelView } from './BugBlasterSelectLevelView';
import { BugBlasterGlobalContext } from '../BugBlasterGlobalContext';
const { ccclass } = _decorator;

@ccclass('BugBlasterHomeView')
@TBundleName("BugBlaster")
export class BugBlasterHomeView extends FullView {
    @Path("startBtn")
    startBtn: Node = null;
    @Path("continueBtn", Button)
    continueBtn: Button = null;
    @Path("levelsBtn")
    levelsBtn: Node = null;
    @Path("lobbyBtn")
    lobbyBtn: Node = null;
    @Path("settingsBtn")
    settingsBtn: Node = null;

    private savedLevel = 0;

    onMount(): void {
        this.startBtn.on(Node.EventType.TOUCH_END, this.onClickStartBtn, this);
        this.continueBtn.node.on(Button.EventType.CLICK, this.onClickContinueBtn, this);
        this.levelsBtn.on(Node.EventType.TOUCH_END, this.onClickLevelsBtn, this);
        this.lobbyBtn.on(Node.EventType.TOUCH_END, this.onClickLobbyBtn, this);
        this.settingsBtn.on(Node.EventType.TOUCH_END, this.onClickSettingsBtn, this);
    }

    onShow(): void {
        const level = Number(this.getInt(BugBlasterGlobalContext.DataKey));
        const canContinue = Number.isInteger(level) && level > 0;
        this.savedLevel = canContinue ? level : 0;
        this.continueBtn.interactable = canContinue;
        this.continueBtn.getComponent(Sprite).grayscale = !canContinue;
    }

    onClickContinueBtn(): void {
        if (!this.savedLevel) return;
        this.hide();
        this.trigger(BugBlasterGlobalContext.EventMsg.START_GAME, this.savedLevel);
    }

    onClickStartBtn(e){
        this.hide();
        this.trigger(BugBlasterGlobalContext.EventMsg.START_GAME, 1);
    }

    onClickLevelsBtn(e){
        BugBlasterSelectLevelView.show();
    }

    onClickLobbyBtn(e){
        stopGame();
    }

    onClickSettingsBtn(e){
        
    }
}