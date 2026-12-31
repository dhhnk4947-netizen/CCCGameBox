import { _decorator, Button } from 'cc';
import { Path } from '../../../Common/Tea/decorators/tea.decorators';
import { PopView, TBundleName } from '../../../Common/Tea/UI/UIView';
const { ccclass } = _decorator;

@ccclass('PawParadeHelpView')
@TBundleName("PawParade")
export class PawParadeHelpView extends PopView {
    @Path('panel/closeBtn', Button)
    closeBtn: Button = null;
    @Path('panel/confirmBtn', Button)
    confirmBtn: Button = null;

    onMount(): void {
        this.closeBtn.node.on(Button.EventType.CLICK, this.hide, this);
        this.confirmBtn.node.on(Button.EventType.CLICK, this.hide, this);
    }
}
