import { _decorator, Node } from 'cc';
import GameItem from '../../Common/Tea/UI/GameItem';
import { SCREEN_TYPE } from '../../Common/Tea/UI/UIPage';
import { GameMapper } from '../../Common/Tea/UI/GameMapper';
import { Path } from '../../Common/Tea/decorators/tea.decorators';
import { BugBlasterHomeView } from './view/BugBlasterHomeView';
const { ccclass, property } = _decorator;

@ccclass('BugBlaster')
@GameMapper('BugBlaster', 'main', SCREEN_TYPE.PORTRAIT)
export class BugBlaster extends GameItem {
    @Path("base")
    base: Node = null;
    @Path("")
    quitBtn: Node = null;
    @Path("")
    withdrawBtn: Node = null;
    @Path("")
    removeBtn: Node = null;
    @Path("")
    reOrderBtn: Node = null;

    onMount(): void {
        this.quitBtn.on(Node.EventType.TOUCH_END, this.onClickQuitBtn, this);
        this.withdrawBtn.on(Node.EventType.TOUCH_END, this.onClickwithdrawBtn, this);
        this.removeBtn.on(Node.EventType.TOUCH_END, this.onClickRemoveBtn, this);
        this.reOrderBtn.on(Node.EventType.TOUCH_END, this.onClickReOrderBtn, this);
    }

    onInit(...params: any[]): void {
        this.base.active = false;
        BugBlasterHomeView.resetTo();
    }

    initLevel(){
        this.base.active = true;

    }

    gameOver(){
        this.base.active = false;
    }
    

    onClickQuitBtn(e){

    }

    onClickwithdrawBtn(e){

    }

    onClickRemoveBtn(e){

    }

    onClickReOrderBtn(e){

    }
}