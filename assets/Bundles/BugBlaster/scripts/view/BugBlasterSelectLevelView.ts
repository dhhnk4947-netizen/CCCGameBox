import { _decorator, Component, Node } from 'cc';
import { FullView, PopView, TBundleName } from '../../../Common/Tea/UI/UIView';
import { Path } from '../../../Common/Tea/decorators/tea.decorators';
const { ccclass, property } = _decorator;

@ccclass('BugBlasterSelectLevelView')
@TBundleName("BugBlaster")
export class BugBlasterSelectLevelView extends PopView {
    @Path("mask")
    mask: Node = null;
    @Path("")
    item: Node = null;
    @Path("preBtn")
    preBtn: Node = null;
    @Path("nextBtn")
    nextBtn: Node = null;

    onMount(): void {
        this.mask.on(Node.EventType.TOUCH_END, this.onTouchMaskEnd, this);
        // this.preBtn.on(Node.EventType.TOUCH_END, this.onClickPreBtn, this);
        // this.nextBtn.on(Node.EventType.TOUCH_END, this.onClickNextBtn, this);
    }

    onTouchMaskEnd(e){
        this.hide();
    }

    onClickPreBtn(e){
        
    }

    onClickNextBtn(e){
    }
}