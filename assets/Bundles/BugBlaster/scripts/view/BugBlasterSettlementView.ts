import { _decorator, Button, Label, Node, Sprite } from 'cc';
import { PopView, TBundleName } from '../../../Common/Tea/UI/UIView';
import { Path } from '../../../Common/Tea/decorators/tea.decorators';
import { BugBlasterGlobalContext } from '../BugBlasterGlobalContext';
const { ccclass } = _decorator;

@ccclass('BugBlasterSettlementView')
@TBundleName("BugBlaster")
export class BugBlasterSettlementView extends PopView {
    @Path("winBase")
    winBase: Node = null;
    @Path("loseBase")
    loseBase: Node = null;
    @Path("winBase/divider_win/Label", Label)
    winLevel: Label = null;
    @Path("loseBase/divider_lose/Label", Label)
    loseLevel: Label = null;
    @Path("winBase/Label", Label)
    winMessage: Label = null;
    @Path("loseBase/Label", Label)
    loseMessage: Label = null;
    @Path("winBase/btn_next", Sprite)
    nextSprite: Sprite = null;
    @Path("winBase/btn_next", Button)
    nextBtn: Button = null;
    @Path("winBase/btn_home_green", Button)
    winHomeBtn: Button = null;
    @Path("loseBase/btn_retry", Button)
    retryBtn: Button = null;
    @Path("loseBase/btn_home_blue", Button)
    loseHomeBtn: Button = null;

    private level = 0;

    onMount(): void {
        this.nextBtn.node.on(Node.EventType.TOUCH_END, () => {
            if (this.nextBtn.interactable) this.startLevel(this.level + 1);
        }, this);
        this.retryBtn.node.on(Node.EventType.TOUCH_END, () => this.startLevel(this.level), this);
        this.winHomeBtn.node.on(Node.EventType.TOUCH_END, this.goHome, this);
        this.loseHomeBtn.node.on(Node.EventType.TOUCH_END, this.goHome, this);
    }

    onInit(level: number, isWin: boolean, total: number, remaining: number, hasNext: boolean): void {
        this.level = level;
        this.winBase.active = isWin;
        this.loseBase.active = !isWin;
        this.nextBtn.interactable = isWin && hasNext;
        this.nextSprite.grayscale = !this.nextBtn.interactable;
        if (isWin) {
            this.winLevel.string = `第${level}关`;
            this.winMessage.string = `${total}张牌已全部消除`;
        } else {
            this.loseLevel.string = `第${level}关`;
            this.loseMessage.string = `还剩${remaining}张牌未消除，再接再厉`;
        }
    }

    private startLevel(level: number): void {
        this.hide();
        this.trigger(BugBlasterGlobalContext.EventMsg.START_GAME, level);
    }

    private goHome(): void {
        this.hide();
        this.trigger(BugBlasterGlobalContext.EventMsg.STOP_GAME);
    }
}
