import PropTypes from "prop-types";
import { useRef } from "react";
import { Alert, Button, Form, Input, Select, Tag, Typography } from "antd";
import { PaperClipOutlined, SendOutlined } from "@ant-design/icons";
import CustomInput from "@components/form/CustomInput";
import useWhatsAppReply from "@hooks/useWhatsAppReply";
import { MEDIA_ACCEPT } from "@utils/whatsappMedia";
import QuickReplyPicker from "./QuickReplyPicker";

const { Text } = Typography;

function ReplyBox({ conversationId, windowOpen, windowRemaining, contactName }) {
  const reply = useWhatsAppReply({ windowOpen, conversationId, contactName });
  const fileInputRef = useRef(null);

  if (!reply.templateMode) {
    return (
      <div className="border-t border-gray-200 p-3 flex flex-col gap-2 bg-white">
        <div className="flex items-center justify-between gap-2">
          <Text type="secondary" className="text-xs">
            Reply window open · {windowRemaining}
          </Text>
          <Button type="link" size="small" onClick={reply.showTemplates}>
            Send a template
          </Button>
        </div>
        {reply.attachment ? (
          <div>
            <Tag closable onClose={reply.clearAttachment} className="!mr-0 max-w-full truncate">
              <PaperClipOutlined /> {reply.attachment.name}
            </Tag>
          </div>
        ) : null}
        <div className="relative flex items-end gap-2">
          <QuickReplyPicker picker={reply.quickReplies} />
          <Button
            icon={<PaperClipOutlined />}
            onClick={() => fileInputRef.current?.click()}
            disabled={reply.sending}
            aria-label="Attach a file"
          />
          <input
            ref={fileInputRef}
            type="file"
            accept={MEDIA_ACCEPT}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) reply.attachFile(file);
              e.target.value = "";
            }}
          />
          <Input.TextArea
            autoSize={{ minRows: 1, maxRows: 6 }}
            maxLength={4096}
            placeholder={
              reply.attachment
                ? "Add a caption (optional), then press Send"
                : 'Type a message, or "/" for quick replies (Enter to send, Shift+Enter for a new line)'
            }
            value={reply.text}
            onChange={(e) => reply.setText(e.target.value)}
            onKeyDown={reply.onTextKeyDown}
            disabled={reply.sending}
          />
          <Button
            type="primary"
            icon={<SendOutlined />}
            onClick={reply.submitText}
            loading={reply.sending}
            disabled={!reply.canSendText}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="border-t border-gray-200 p-3 flex flex-col gap-2 bg-white max-h-[55%] overflow-y-auto">
      {reply.canUseText ? (
        <div className="flex justify-end">
          <Button type="link" size="small" onClick={reply.showText}>
            Back to free text
          </Button>
        </div>
      ) : (
        <Alert
          type="info"
          showIcon
          message="The 24-hour reply window is closed. WhatsApp only allows approved templates until the customer writes again."
        />
      )}
      <Select
        showSearch
        allowClear
        placeholder="Choose an approved template"
        options={reply.templateOptions}
        value={reply.selectedKey}
        onChange={reply.selectTemplate}
        loading={reply.templatesLoading}
        optionFilterProp="label"
        notFoundContent={reply.templatesLoading ? "Loading…" : "No approved templates"}
      />
      {reply.selectedKey ? (
        <Form key={reply.templateFormKey} form={reply.templateForm} layout="vertical" preserve={false}>
          {reply.templateVariables.map((variable) => (
            <CustomInput
              key={variable.index}
              name={`v${variable.index}`}
              label={`{{${variable.index}}} ${variable.name || ""}`.trim()}
              placeholder={variable.example}
              rules={[{ whitespace: true, message: "Cannot be blank" }]}
            />
          ))}
          <div className="text-xs text-gray-600 bg-gray-50 p-2 rounded whitespace-pre-wrap mb-2">
            {reply.templatePreview}
          </div>
          <Button type="primary" icon={<SendOutlined />} onClick={reply.submitTemplate} loading={reply.sending} block>
            Send template
          </Button>
        </Form>
      ) : null}
    </div>
  );
}

ReplyBox.propTypes = {
  conversationId: PropTypes.string.isRequired,
  windowOpen: PropTypes.bool,
  windowRemaining: PropTypes.string,
  contactName: PropTypes.string,
};

export default ReplyBox;
