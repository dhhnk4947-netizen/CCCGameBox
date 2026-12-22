import { _decorator, Button, Color, Component, Node, Sprite } from 'cc';
import { FullView, TBundleName } from '../../../Common/Tea/UI/UIView';
import { Path } from '../../../Common/Tea/decorators/tea.decorators';
import { TreasureHunterGlobalContext, TreasureHunterStorageData } from '../TreasureHunterGlobalContext';
const { ccclass, property } = _decorator;

@ccclass('TreasureHunterHomeView')
@TBundleName("TreasureHunter")
export class TreasureHunterHomeView extends FullView {
    @Path("btns/continue_btn")
    continueBtn: Node = null;
    @Path("btns/new_btn")
    newBtn: Node = null;
    @Path("btns/setting_btn")
    settingBtn: Node = null;
    @Path("btns/back_btn")
    backBtn: Node = null;

    _config: TreasureHunterStorageData = null;
    onMount(): void {
        this.continueBtn.on(Node.EventType.TOUCH_END, this.onClickContinueBtn, this);
        this.newBtn.on(Node.EventType.TOUCH_END, this.onClickNewBtn, this);
        this.settingBtn.on(Node.EventType.TOUCH_END, this.onClickSettingBtn, this);
        this.backBtn.on(Node.EventType.TOUCH_END, this.onClickBackBtn, this);
    }

    onShow(): void {
        this._config = this.getObj(TreasureHunterGlobalContext.DataKey);
        this.checkContinueBtn();
    }

    onClickContinueBtn(e) {
        if (!(this._config?.currLevel >= 1)) return;
        this.trigger(TreasureHunterGlobalContext.EventMsg.RESTART_GAME, this._config);
        this.hide();
    }

    onClickNewBtn(e) {
        const config = TreasureHunterGlobalContext.createProgress({
            maxLevel: this._config?.maxLevel,
            maxScore: this._config?.maxScore,
        });
        this.trigger(TreasureHunterGlobalContext.EventMsg.RESTART_GAME, config);
        this.hide();
    }

    onClickSettingBtn(e) {

    }

    onClickBackBtn(e) {
        stopGame();
    }

    checkContinueBtn() {
        if (!this._config?.currLevel || this._config.currLevel < 1) {
            this.continueBtn.getComponent(Sprite).color = new Color("#ADADAD");
            this.continueBtn.getComponent(Button).interactable = false;
        } else {
            this.continueBtn.getComponent(Sprite).color = new Color("#ffffff");
            this.continueBtn.getComponent(Button).interactable = true;
        }

    }
}

