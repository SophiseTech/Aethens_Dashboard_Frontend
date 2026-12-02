import { useEffect } from "react";
import PropTypes from "prop-types";
import { Form, Modal } from "antd";
import CustomForm from "@components/form/CustomForm";
import CustomInput from "@components/form/CustomInput";
import CustomTextArea from "@components/form/CustomTextArea";
import CustomSwitch from "@components/form/CustomSwitch";
import CustomSubmit from "@components/form/CustomSubmit";
import { QUICK_REPLY_MAX_BODY, QUICK_REPLY_SHORTCUT_PATTERN } from "@utils/whatsappQuickReply";

const EMPTY = { shortcut: "", title: "", body: "", isActive: true };

function QuickReplyForm({ open, selected, saving, onSave, onClose }) {
  const [form] = Form.useForm();

  useEffect(() => {
    if (!open) return;
    form.setFieldsValue(selected
      ? { shortcut: selected.shortcut, title: selected.title, body: selected.body, isActive: selected.isActive }
      : EMPTY);
  }, [open, selected, form]);

  return (
    <Modal
      title={selected ? `Edit /${selected.shortcut}` : "New Quick Reply"}
      open={open}
      onCancel={onClose}
      footer={null}
      destroyOnClose
    >
      <CustomForm form={form} initialValues={EMPTY} action={onSave} resetOnFinish={false}>
        <CustomInput
          name="shortcut"
          label="Shortcut"
          placeholder="fees"
          extra='Staff type "/" followed by this, e.g. /fees. Lowercase letters, numbers, - and _.'
          inputProps={{ addonBefore: "/", maxLength: 30 }}
          rules={[{
            validator: (_r, value) => {
              const v = (value || "").trim().replace(/^\//, "").toLowerCase();
              return !v || QUICK_REPLY_SHORTCUT_PATTERN.test(v)
                ? Promise.resolve()
                : Promise.reject(new Error("Use only a-z, 0-9, - and _ (no spaces)"));
            },
          }]}
        />
        <CustomInput name="title" label="Title" placeholder="Fee details" inputProps={{ maxLength: 100 }} />
        <CustomTextArea
          name="body"
          label="Message"
          placeholder="Hi {{name}}, our course fee is…"
          inputProps={{ autoSize: { minRows: 4, maxRows: 12 }, maxLength: QUICK_REPLY_MAX_BODY, showCount: true }}
        />
        <div className="-mt-3 mb-4 text-xs text-gray-500">
          {"{{name}}"} is replaced with the contact&apos;s name when inserted.
        </div>
        <CustomSwitch name="isActive" label="Active" />
        <CustomSubmit className="bg-primary" label="Save" loading={saving} disabled={saving} />
      </CustomForm>
    </Modal>
  );
}

QuickReplyForm.propTypes = {
  open: PropTypes.bool.isRequired,
  selected: PropTypes.object,
  saving: PropTypes.bool,
  onSave: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default QuickReplyForm;
