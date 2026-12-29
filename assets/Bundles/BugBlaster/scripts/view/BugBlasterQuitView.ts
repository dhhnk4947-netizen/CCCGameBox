import { _decorator, Component, Node } from 'cc';
import { PopView, TBundleName } from '../../../Common/Tea/UI/UIView';
import { Path } from '../../../Common/Tea/decorators/tea.decorators';
import { BugBlasterHomeView } from './BugBlasterHomeView';
import { BugBlasterGlobalContext } from '../BugBlasterGlobalContext';
const { ccclass, property } = _decorator;

@ccclass('BugBlasterQuitView')
@TBundleName("BugBlaster")
export class BugBlasterQuitView extends PopView {
    @Path("continueBtn")
    continueBtn: Node = null;
    @Path("quitBtn")
    quitBtn: Node = null;

    onMount(): void {
        this.continueBtn.on(Node.EventType.TOUCH_END, this.onClickContinueBtn, this);
        this.quitBtn.on(Node.EventType.TOUCH_END, this.onClickQuitBtn, this);
    }

    onClickContinueBtn(e){
        this.hide();
    }

    onClickQuitBtn(e){
        this.hide();
        this.trigger(BugBlasterGlobalContext.EventMsg.STOP_GAME);
    }
}