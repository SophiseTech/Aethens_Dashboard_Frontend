import Title from "@components/layouts/Title";
import StaffItemsPanel from "@components/StaffItemsPanel";
import useUser from "@hooks/useUser";

// A staff member's own issued items. The server allows reading your own list without
// any permission; the panel hides the add/edit/return controls for users without staff_item:write.
function MyItems() {
  const { user } = useUser();

  return (
    <Title title="My Items">
      {user?._id ? <StaffItemsPanel staffId={user._id} /> : null}
    </Title>
  );
}

export default MyItems;
