import { _decorator, assert, error, instantiate, Node, Prefab } from 'cc';
import GameItem from '../../Common/Tea/UI/GameItem';
import UIPage, { SCREEN_TYPE } from '../../Common/Tea/UI/UIPage';
import { GameMapper } from '../../Common/Tea/UI/GameMapper';
import { Path } from '../../Common/Tea/decorators/tea.decorators';
import { BugBlasterHomeView } from './view/BugBlasterHomeView';
import { BugBlasterGlobalContext } from './BugBlasterGlobalContext';
import TAssetManager from '../../Common/Tea/Util/TAssetManager';
import { Autowired } from '../../Common/Tea/Util/SingletonFactory';
import { BugBlasterQuitView } from './view/BugBlasterQuitView';
const { ccclass, property } = _decorator;

@ccclass('BugBlaster')
@GameMapper('BugBlaster', 'main', SCREEN_TYPE.PORTRAIT)
export class BugBlaster extends GameItem {
    @Path("base")
    base: Node = null;
    @Path("base/levelBase")
    levelBase: Node = null;
    @Path("base/backBtn")
    quitBtn: Node = null;
    @Path("")
    withdrawBtn: Node = null;
    @Path("")
    removeBtn: Node = null;
    @Path("")
    reOrderBtn: Node = null;
    @Autowired(UIPage)
    uiPage: UIPage = null;

    onMount(): void {
        this.quitBtn.on(Node.EventType.TOUCH_END, this.onClickQuitBtn, this);
        // this.withdrawBtn.on(Node.EventType.TOUCH_END, this.onClickwithdrawBtn, this);
        // this.removeBtn.on(Node.EventType.TOUCH_END, this.onClickRemoveBtn, this);
        // this.reOrderBtn.on(Node.EventType.TOUCH_END, this.onClickReOrderBtn, this);
    }

    onShow(): void {
        this.on(BugBlasterGlobalContext.EventMsg.START_GAME, this.initGame, this);
        this.on(BugBlasterGlobalContext.EventMsg.STOP_GAME, this.toHomeView, this);
    }

    onHide(): void {
        this.off(BugBlasterGlobalContext.EventMsg.START_GAME, this.initGame);
        this.off(BugBlasterGlobalContext.EventMsg.STOP_GAME, this.toHomeView);
    }

    onInit(...params: any[]): void {
        this.base.active = false;
        BugBlasterHomeView.resetTo();
    }

    initGame(level: number){
        this.uiPage.CloseAllUI();
        this.base.active = true;
        TAssetManager.load("prefabs/levels/level"+level, "BugBlaster", Prefab, (error, assert: Prefab)=>{
            if(error){
                throw ERROR(error);
            }
            const levelNode = instantiate(assert);
            this.levelBase.removeAllChildren();
            this.levelBase.addChild(levelNode);
        })
    }

    gameOver(){
    }
    
    toHomeView(){
        this.base.active = false;
        this.levelBase.removeAllChildren();
        BugBlasterHomeView.resetTo();
    }

    onClickQuitBtn(e){
        BugBlasterQuitView.show();
    }

    onClickwithdrawBtn(e){

    }

    onClickRemoveBtn(e){

    }

    onClickReOrderBtn(e){

    }
}