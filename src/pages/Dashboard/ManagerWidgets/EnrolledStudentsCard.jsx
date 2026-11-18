import { useState } from 'react';
import { Card, Tooltip } from 'antd';
import { TeamOutlined } from '@ant-design/icons';
import { useStore } from 'zustand';
import userStore from '@stores/UserStore';
import EnrolledStudentsModal from '@pages/Dashboard/ManagerWidgets/EnrolledStudentsModal';

const PRIMARY = '#4F651E';

// Dashboard "Enrolled Students" tile: the count from userStore.summary, opening the
// student list for the same center + date range on click.
function EnrolledStudentsCard() {
    const totalStudents = useStore(userStore, (state) => state.summary?.totalStudents || 0);
    const [modalOpen, setModalOpen] = useState(false);

    return (
        <>
            <Tooltip title="View enrolled students">
                <Card
                    size="small"
                    className="border border-border text-center bg-card cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => setModalOpen(true)}
                >
                    <div className="flex flex-col items-center gap-1">
                        <TeamOutlined style={{ color: PRIMARY, fontSize: 22 }} />
                        <div className="text-2xl font-bold" style={{ color: PRIMARY }}>
                            {totalStudents.toLocaleString('en-IN')}
                        </div>
                        <div className="text-xs text-gray-500">Enrolled Students ↗</div>
                    </div>
                </Card>
            </Tooltip>
            <EnrolledStudentsModal open={modalOpen} onClose={() => setModalOpen(false)} />
        </>
    );
}

export default EnrolledStudentsCard;
