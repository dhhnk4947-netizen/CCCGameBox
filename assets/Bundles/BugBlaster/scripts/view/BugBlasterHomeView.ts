import { _decorator, Component, Node } from 'cc';
import { FullView, TBundleName } from '../../../Common/Tea/UI/UIView';
import { Path } from '../../../Common/Tea/decorators/tea.decorators';
import { BugBlasterSelectLevelView } from './BugBlasterSelectLevelView';
import { BugBlasterGlobalContext } from '../BugBlasterGlobalContext';
const { ccclass, property } = _decorator;

@ccclass('BugBlasterHomeView')
@TBundleName("BugBlaster")
export class BugBlasterHomeView extends FullView {
    @Path("startBtn")
    startBtn: Node = null;
    @Path("levelsBtn")
    levelsBtn: Node = null;
    @Path("lobbyBtn")
    lobbyBtn: Node = null;
    @Path("settingsBtn")
    settingsBtn: Node = null;

    onMount(): void {
        this.startBtn.on(Node.EventType.TOUCH_END, this.onClickStartBtn, this);
        this.levelsBtn.on(Node.EventType.TOUCH_END, this.onClickLevelsBtn, this);
        this.lobbyBtn.on(Node.EventType.TOUCH_END, this.onClickLobbyBtn, this);
        this.settingsBtn.on(Node.EventType.TOUCH_END, this.onClickSettingsBtn, this);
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