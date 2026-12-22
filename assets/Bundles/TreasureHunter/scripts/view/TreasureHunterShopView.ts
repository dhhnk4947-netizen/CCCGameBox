import { _decorator, Label, Node, Sprite, SpriteFrame } from 'cc';
import { FullView, onShow, TBundleName } from '../../../Common/Tea/UI/UIView';
import TAssetManager from '../../../Common/Tea/Util/TAssetManager';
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
    @Path("shop_panel/ScrollView/view/item")
    productItem: Node = null;

    private iconProducts = new WeakMap<Sprite, number>();

    @onShow
    private refreshProducts() {
        const context = this.getInst(TreasureHunterGlobalContext);
        const config = context.shopConfig[context.getLevelNumber()];
        const count = this.drawWeighted(config?.countPool ?? [])?.[0] ?? 0;
        let pool = config?.itemPool ?? [];
        const products: { id: number, price: number }[] = [];
        while (products.length < count && pool.length) {
            const entry = this.drawWeighted(pool);
            if (!entry) break;
            const [id, , minPrice, maxPrice] = entry;
            const price = minPrice + Math.floor(Math.random() * (maxPrice - minPrice + 1));
            products.push({ id, price });
            pool = pool.filter(([candidate]) => candidate !== id);
        }

        this.productList.initList(products.length, (index: number, item: Node) => {
            if (!products[index]) return false;
            const { id, price } = products[index];
            const product = context.getPropsConfigByKey(String(id));
            item.getChildByPath("title/label").getComponent(Label).string = product.name;
            item.getChildByName("desc").getComponent(Label).string = product.desc;
            item.getChildByPath("coin/label").getComponent(Label).string = String(price);
            const icon = item.getChildByName("icon").getComponent(Sprite);
            this.iconProducts.set(icon, id);
            icon.spriteFrame = null;
            TAssetManager.load(`textures/TreasureHunterShopView/props/${id}/spriteFrame`, "TreasureHunter", SpriteFrame, (err, frame) => {
                if (!err && icon.isValid && this.iconProducts.get(icon) === id) {
                    icon.spriteFrame = frame as SpriteFrame;
                }
            });
            return true;
        }, this.productItem);
    }

    private drawWeighted<T extends number[]>(pool: T[]): T | undefined {
        let roll = Math.random() * pool.reduce((total, [, weight]) => total + weight, 0);
        for (const entry of pool) {
            roll -= entry[1];
            if (roll < 0) return entry;
        }
    }

    onMount(): void {
        this.nextBtn.on(Node.EventType.TOUCH_END, this.onClickNextBtn, this);
        this.backBtn.on(Node.EventType.TOUCH_END, this.onClickBackBtn, this);
    }

    onShow(): void {
    }


    onClickNextBtn(e) {
        const context = this.getInst(TreasureHunterGlobalContext);
        context.addLevel();
        context.saveProgress();
        const progress = this.getObj(TreasureHunterGlobalContext.DataKey);
        this.trigger(TreasureHunterGlobalContext.EventMsg.RESTART_GAME, progress);
        this.hide();
    }

    onClickBackBtn(e) {
        TreasureHunterHomeView.resetTo();
    }
}

