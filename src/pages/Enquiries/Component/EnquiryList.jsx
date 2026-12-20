import { useEffect, useState, useCallback } from "react";
import { Alert, Button, Segmented, Table, Tag, Tooltip, message } from "antd";
import { DownloadOutlined } from "@ant-design/icons";
import useCan from "@hooks/useCan";
import { useNavigate, useLocation } from "react-router-dom";
import enquiryStore from "@stores/EnquiryStore";
import EnquiryDetailsDrawer from "@pages/Enquiries/Component/EnquiryDetailsDrawer";
import ViewWiseFilters from './ViewWiseFilters'
import { formatCenterCounts, formatDate, formatDateTime } from "@utils/helper";
import Chip from "@components/Chips/Chip";
import EnquiryDashboard from "@pages/Enquiries/Component/EnquiryDashboard";
import userStore from "@stores/UserStore";
import centersStore from "@stores/CentersStore";
import enquiryService from "@services/Enquiry";
import dayjs from "dayjs";
import { capitalize } from "lodash";
import { age_categories } from "@utils/constants";

function EnquiryList() {
  const {
    enquiries,
    loading,
    getEnquiries,
    total,
    otherCenters,
    searchQuery,
    searchTotal,
    search,
    refresh,
    setRefresh,
    exporting,
    downloadEnquiries,
  } = enquiryStore();
  const { user } = userStore();
  const { can } = useCan();
  const { selectedCenter } = centersStore();

  const nav = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);

  // default view / page from URL params
  const currentPage = parseInt(queryParams.get("page")) || 1;
  const selectedView = queryParams.get("view") || 'All';
  const enquiryIdFromUrl = queryParams.get("enquiryId");

  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selectedEnquiry, setSelectedEnquiry] = useState(null);
  // const [selectedView, setSelectedView] = useState("All");
  const [activeFilters, setActiveFilters] = useState({});

  // Filters for the list and the Excel download, so both always show the same rows
  const currentFilters = { ...activeFilters, stage: selectedView, centerId: selectedCenter };

  const fetchEnquiries = useCallback(() => {
    if (searchQuery) {
      search(10, { searchQuery }, currentPage);
    } else {
      getEnquiries(10, currentPage, currentFilters);
    }
  }, [searchQuery, getEnquiries, search, currentPage, selectedView, selectedCenter, activeFilters]);

  useEffect(() => {
    fetchEnquiries();
    // fetchEnquiries depends on searchQuery/currentPage/selectedView
    // include fetchEnquiries to satisfy exhaustive-deps
  }, [selectedView, currentPage, searchQuery, fetchEnquiries, selectedCenter, refresh]);

  useEffect(() => {
    if (refresh) {
      fetchEnquiries()
      setRefresh(false)
    }
  }, [refresh])


  // Handle enquiryId from URL to auto-open drawer
  useEffect(() => {
    const openEnquiryFromUrl = async () => {
      if (enquiryIdFromUrl) {
        try {
          const enquiry = await enquiryService.getEnquiryDetails(enquiryIdFromUrl);
          if (enquiry) {
            setSelectedEnquiry(enquiry);
            setDrawerVisible(true);
            // Clear the enquiryId from URL after opening
            const newParams = new URLSearchParams(location.search);
            newParams.delete("enquiryId");
            nav(`?${newParams.toString()}`, { replace: true });
          }
        } catch (error) {
          console.error("Error fetching enquiry:", error);
          message.error("Failed to load enquiry details");
        }
      }
    };
    openEnquiryFromUrl();
  }, [enquiryIdFromUrl]);

  const updateURL = (page, view) => {
    nav(`?page=${page}&view=${view}`, { replace: true });
  };

  const handlePageChange = (page) => {
    updateURL(page, selectedView);
  };

  const handleRowClick = (record) => {
    setSelectedEnquiry(record);
    setDrawerVisible(true);
  };

  // const enquiriesToDisplay = useMemo(() => {
  //   const base = searchQuery ? searchResults : enquiries;
  //   if (selectedView === "All") return base;
  //   return base.filter(
  //     (item) => item.stage?.toLowerCase() === selectedView.toLowerCase()
  //   );
  // }, [enquiries, searchResults, searchQuery, selectedView]);

  // Enrolled and Closed tabs show their own outcome date in place of Created/Updated At
  const stageDateColumn = {
    Enrolled: { title: "Enrolled On", dataIndex: "enrollmentDate", format: formatDate },
    Closed: { title: "Closed On", dataIndex: "closedAt", format: formatDateTime },
  }[selectedView];

  const columns = [
    {
      title: "#",
      dataIndex: 'enquiryNumber',
      key: 'enquiryNumber',
    },
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
      render: (value, record) => (
        <div className="flex gap-2 items-center">
          <p
            className="text-blue-600 cursor-pointer hover:underline"
            onClick={() => handleRowClick(record)}
          >
            {value}
          </p>
          {record?.isTransferred && (<Chip key={value} label="Transferred" size="xs" type="draft" glow={false} />)}
          {record?.isUnfollowed && (
            <Tooltip title={`No update for ${dayjs().diff(dayjs(record.updatedAt), "day")} days`}>
              <Tag color="red" className="!m-0">Not followed up</Tag>
            </Tooltip>
          )}
        </div>
      ),
    },
    {
      title: "Phone",
      dataIndex: "phoneNumber",
    },
    {
      title: "Course Interested",
      dataIndex: "selectedCourses",
      render: (courses) => courses?.map(c => c.course_name).join(", ")
    },
    {
      title: "Age Category",
      dataIndex: "ageCategory",
      render: (value) => {
        return age_categories.find(item => item.value === value)?.label || value
      }
    },
    {
      title: "Class Pref.",
      dataIndex: "classPreference",
      render: (value) => value || "-",
    },
    ...(stageDateColumn
      ? [{
        title: stageDateColumn.title,
        dataIndex: stageDateColumn.dataIndex,
        render: (value) => stageDateColumn.format(value) || "-",
      }]
      : [
        {
          title: selectedView === "Demo" ? "Demo Date" : "Created At",
          dataIndex: "createdAt",
          render: (_, row) => {
            const finalDate =
              (row?.stage === "Demo" && selectedView === "Demo")
                ? row?.demoSlot?.scheduledAt
                : row?.createdAt;

            return formatDateTime(finalDate);
          },
        },
        {
          title: "Updated At",
          dataIndex: "updatedAt",
          render: (value, record) => (
            <span className={record?.isUnfollowed ? "text-red-500 font-semibold" : ""}>
              {formatDateTime(value)}
            </span>
          )
        },
      ]),
    {
      title: "Status",
      dataIndex: "stage",
      render: (_, row) => {
        return row?.stage === "Demo"
          ? <>
            <Tooltip title={`${row?.followUpRemarks || row?.remarks || "No Remarks"}`}>
              <p>{row?.demoSlot?.status || "Not Scheduled"}</p>
              <p>{getFollowUpStatus(row)}</p>
            </Tooltip>
          </>
          : <>
            <Tooltip title={`${row?.followUpRemarks || row?.remarks || "No Remarks"}`}>
              <p className="">{row?.stage}</p>
              <p className="">{getFollowUpStatus(row)}</p>
            </Tooltip>
          </>;
      },
    }
  ];

  const getFollowUpStatus = (enquiry) => {
    if (!enquiry) return
    if (["Enrolled", "Closed"].includes(enquiry.stage)) return ""
    if (!enquiry.followUpDate) {
      return ""
    }
    if (enquiry.followUpDate && dayjs(enquiry.followUpDate).isAfter(dayjs())) {
      return <span className="text-green-500">| Followed-Up</span>
    }
    return <span className="text-red-500">| Follow-Up Overdue</span>
  }

  return (
    <>
      <Segmented
        options={["Dashboard", "All", "New", "Demo", "Unfollowed", "Enrolled", "Closed"]}
        className="w-fit"
        value={selectedView}
        onChange={(view) => {
          setActiveFilters({});
          updateURL(1, view);
        }}
      />

      {selectedView === 'Dashboard' ?
        <EnquiryDashboard />
        :
        <div>
          <ViewWiseFilters
            selectedView={selectedView}
            onApply={(filters) => {
              setActiveFilters(filters);
              updateURL(1, selectedView);
            }}
            onClear={() => {
              setActiveFilters({});
              updateURL(1, selectedView);
            }}
          />

          <div className="flex items-center justify-between">
            <p>Total Enquiries: <span className="font-bold">{total}</span></p>
            {can("enquiry:export") && (
              <Button
                icon={<DownloadOutlined />}
                loading={exporting}
                onClick={() => downloadEnquiries(currentFilters)}
              >
                Download Excel
              </Button>
            )}
          </div>

          {otherCenters?.length > 0 && (
            <Alert
              className="my-2"
              type="warning"
              showIcon
              message={`Also found in other centers: ${formatCenterCounts(otherCenters)}`}
            />
          )}

          <Table
            columns={columns}
            dataSource={enquiries}
            loading={loading}
            pagination={{
              current: currentPage,
              onChange: handlePageChange,
              total: searchQuery ? searchTotal : total,
              pageSize: 10,
            }}
            rowKey="_id"
            rowClassName={(record) => (record?.isUnfollowed ? "bg-red-50" : "")}
          />

          <EnquiryDetailsDrawer
            enquiry={selectedEnquiry}
            visible={drawerVisible}
            onClose={() => setDrawerVisible(false)}
            parentPage="enquiryList"
            fetchEnquiries={fetchEnquiries}
          />
        </div>
      }
    </>
  );
}

export default EnquiryList;
