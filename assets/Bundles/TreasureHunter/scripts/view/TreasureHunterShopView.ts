import { _decorator, Button, Color, Component, Node, Sprite } from 'cc';
import { FullView, TBundleName } from '../../../Common/Tea/UI/UIView';
import { Path } from '../../../Common/Tea/decorators/tea.decorators';
import { TreasureHunterGlobalContext } from '../TreasureHunterGlobalContext';
import { TreasureHunterHomeView } from './TreasureHunterHomeView';
import { VirtureList } from '../../../Common/Tea/components/VirtureList';
const { ccclass, property } = _decorator;

@ccclass('TreasureHunterShopView')
@TBundleName("TreasureHunter")
export class TreasureHunterShopView extends FullView {
    @Path("next_btn")
    nextBtn: Node = null;
    @Path("back_btn")
    backBtn: Node = null;
    @Path("shop_panel/ScrollView", VirtureList)
    productList: VirtureList = null;
    @Path("shop_panel/ScrollView/view/item", VirtureList)
    productItem: Node = null;

    onMount(): void {
        this.nextBtn.on(Node.EventType.TOUCH_END, this.onClickNextBtn, this);
        this.backBtn.on(Node.EventType.TOUCH_END, this.onClickBackBtn, this);
    }

    onShow(): void {
    }


    onClickNextBtn(e) {

    }

    onClickBackBtn(e) {
        TreasureHunterHomeView.resetTo();
    }
}

