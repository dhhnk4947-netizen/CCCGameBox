import { _decorator, Node, tween, Tween, UIOpacity, Vec3 } from 'cc';
import { PopView, TBundleName } from '../../../Common/Tea/UI/UIView';
import { Path } from '../../../Common/Tea/decorators/tea.decorators';
import { TreasureHunterGlobalContext, TreasureHunterStorageData } from '../TreasureHunterGlobalContext';
import { TreasureHunterShopView } from './TreasureHunterShopView';
const { ccclass } = _decorator;

@ccclass('TreasureHunterSettlementView')
@TBundleName("TreasureHunter")
export class TreasureHunterSettlementView extends PopView {
    @Path("winBase")
    winBase: Node = null;
    @Path("lostBase")
    lostBase: Node = null;
    @Path("winBase", UIOpacity)
    winUIOpacity: UIOpacity = null;
    @Path("lostBase", UIOpacity)
    lostUIOpacity: UIOpacity = null;
    @Path("lostBase/retryBtn")
    retryBtn: Node = null;
    @Path("lostBase/backBtn")
    backBtn: Node = null;
    @Path("winBase/nextBtn")
    nextBtn: Node = null;

    _config: TreasureHunterStorageData = null;
    private winPosition: Vec3;
    private lostPosition: Vec3;

    onMount(): void {
        this.winPosition = this.winBase.position.clone();
        this.lostPosition = this.lostBase.position.clone();
        this.retryBtn.on(Node.EventType.TOUCH_END, this.onClickRetryBtn, this);
        this.backBtn.on(Node.EventType.TOUCH_END, this.onClickBackBtn, this);
        this.nextBtn.on(Node.EventType.TOUCH_END, this.onClickNextBtn, this);
    }

    onInit(isWin: boolean): void {
        this._config = this.getObj(TreasureHunterGlobalContext.DataKey);
        if (isWin) {
            this.showWinAnim();
        } else {
            this.showLostAnim();
        }
    }

    showLostAnim() {
        this.winBase.active = false;
        this.showPanel(this.lostBase, this.lostUIOpacity, this.lostPosition);
    }

    showWinAnim() {
        this.lostBase.active = false;
        this.showPanel(this.winBase, this.winUIOpacity, this.winPosition);
    }

    private showPanel(panel: Node, opacity: UIOpacity, position: Vec3) {
        Tween.stopAllByTarget(panel);
        Tween.stopAllByTarget(opacity);
        panel.setPosition(position.x, position.y - 100, position.z);
        opacity.opacity = 0;
        panel.active = true;

        const duration = 0.8;
        tween(panel).to(duration, { position }, { easing: 'quadOut' }).start();
        tween(opacity).to(duration, { opacity: 255 }).start();
    }

    onClickRetryBtn(e) {
        const config = TreasureHunterGlobalContext.createProgress({
            maxLevel: this._config?.maxLevel,
            maxScore: this._config?.maxScore,
        });
        this.trigger(TreasureHunterGlobalContext.EventMsg.RESTART_GAME, config);
        this.hide();
    }

    onClickBackBtn(e) {
        stopGame();
    }

    onClickNextBtn(e) {
        TreasureHunterShopView.resetTo();
        this.hide();
    }
}

