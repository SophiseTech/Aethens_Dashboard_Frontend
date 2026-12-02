import PropTypes from "prop-types";
import { Spin, Typography } from "antd";

const { Text } = Typography;

// Floating list above the reply box, driven by useQuickReplyPicker
function QuickReplyPicker({ picker }) {
  if (!picker?.open) return null;

  return (
    <div
      className="absolute left-0 right-0 bottom-full mb-2 z-20 bg-white border border-gray-200 rounded-lg shadow-lg max-h-72 overflow-y-auto"
      role="listbox"
      aria-label="Quick replies"
    >
      <div className="px-3 py-1.5 text-[11px] text-gray-400 border-b border-gray-100">
        Quick replies · ↑↓ to move · Enter to insert · Esc to close
      </div>
      {picker.loading ? (
        <div className="p-3 flex justify-center"><Spin size="small" /></div>
      ) : picker.items.length === 0 ? (
        <div className="px-3 py-2 text-sm text-gray-500">No quick replies</div>
      ) : (
        picker.items.map((item, index) => (
          <div
            key={item._id}
            role="option"
            aria-selected={index === picker.activeIndex}
            className={`px-3 py-2 cursor-pointer ${index === picker.activeIndex ? "bg-gray-100" : "hover:bg-gray-50"}`}
            onMouseEnter={() => picker.setActiveIndex(index)}
            // mousedown, not click, so the textarea keeps focus
            onMouseDown={(event) => {
              event.preventDefault();
              picker.pick(item);
            }}
          >
            <div className="flex items-baseline gap-2">
              <Text strong className="text-sm">/{item.shortcut}</Text>
              <Text type="secondary" className="text-xs truncate">{item.title}</Text>
            </div>
            <div className="text-xs text-gray-500 truncate">{item.body}</div>
          </div>
        ))
      )}
    </div>
  );
}

QuickReplyPicker.propTypes = {
  picker: PropTypes.shape({
    open: PropTypes.bool,
    loading: PropTypes.bool,
    items: PropTypes.array,
    activeIndex: PropTypes.number,
    setActiveIndex: PropTypes.func,
    pick: PropTypes.func,
  }),
};

export default QuickReplyPicker;
