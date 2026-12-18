import { _decorator, Button, Color, Component, Node, Sprite } from 'cc';
import { FullView, TBundleName } from '../../../Common/Tea/UI/UIView';
import { Path } from '../../../Common/Tea/decorators/tea.decorators';
import { TreasureHunterGlobalContext } from '../TreasureHunterGlobalContext';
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

    _config: TreasureHunterGlobalContext.IStorageData = null;
    onMount(): void {
        this.continueBtn.on(Node.EventType.TOUCH_END, this.onClickContinueBtn, this);
        this.newBtn.on(Node.EventType.TOUCH_END, this.onClickNewBtn, this);
        this.settingBtn.on(Node.EventType.TOUCH_END, this.onClickSettingBtn, this);
        this.backBtn.on(Node.EventType.TOUCH_END, this.onClickBackBtn, this);
    }

    onShow(): void {
        const config: TreasureHunterGlobalContext.IStorageData = this.getObj(TreasureHunterGlobalContext.DataKey);
        this._config = config;
        if (Object.keys(this._config).length == 0) {
            this._config = {
                currLevel: 0,
                maxLevel: 0,
                currScore: 0,
                maxScore: 0,
                props: {}
            }
        }
        this.checkContinueBtn();
    }

    onClickContinueBtn(e) {
        this.trigger(TreasureHunterGlobalContext.EventMsg.RESTART_GAME, this._config);
        this.hide();
    }

    onClickNewBtn(e) {
        const config: TreasureHunterGlobalContext.IStorageData = {
            currLevel: 1,
            maxLevel: 0,
            currScore: 0,
            maxScore: 0,
            props: {}
        }
        this.trigger(TreasureHunterGlobalContext.EventMsg.RESTART_GAME, config);
        this.hide();
    }

    onClickSettingBtn(e) {

    }

    onClickBackBtn(e) {
        stopGame();
    }

    checkContinueBtn() {
        if (!this._config.currLevel || this._config.currLevel < 1) {
            this.continueBtn.getComponent(Sprite).color = new Color("#ADADAD");
            this.continueBtn.getComponent(Button).interactable = false;
        } else {
            this.continueBtn.getComponent(Sprite).color = new Color("#ffffff");
            this.continueBtn.getComponent(Button).interactable = true;
        }

    }
}

