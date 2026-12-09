import useProjectsView from '@hooks/business/useProjectsView';
import ProjectCard from '@pages/FinalProject/Components/ProjectCard';
import { Card, List, Typography, Empty, Skeleton, Button } from 'antd';
import TitleLayout from '@components/layouts/Title'

const { Text } = Typography;

function FinalProjectStudentView() {
  const { projectsInfo, viewContext, loading, handleViewProjectDetails, showAllLevels, toggleAllLevels } = useProjectsView();
  const { projects } = projectsInfo;

  // Level of the projects on screen in the default (current level) view
  const currentLevel = projects?.[0]?.courseId?.level;
  const levelToolbar = (
    <div className="flex justify-between items-center flex-wrap gap-2">
      <Text type="secondary">
        {showAllLevels
          ? 'Showing projects from all levels'
          : currentLevel && `Showing ${currentLevel.replace(/^level/i, 'Level ')} projects`}
      </Text>
      <Button onClick={toggleAllLevels}>
        {showAllLevels ? 'Show current level' : 'Load all level projects'}
      </Button>
    </div>
  );

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto p-6 min-h-screen space-y-4">
        {[1, 2].map(i => (
          <Card key={i}>
            <Skeleton active paragraph={{ rows: 3 }} />
          </Card>
        ))}
      </div>
    );
  }

  if (!projects?.length) {
    return (
      <TitleLayout title="Final Projects">
        <div className="w-full mx-auto p-6 space-y-4">
          {levelToolbar}
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <div className="text-gray-500">
                <p className="mb-1">No projects found</p>
                {(viewContext.isManagerView || viewContext.isFacultyView) ?
                  <Text type="secondary" className="text-sm">
                    No projects have been created for this student yet
                  </Text>
                  :
                  <Text type="secondary" className="text-sm">
                    You haven&apos;t been enrolled in any final projects yet
                  </Text>
                }
              </div>
            }
          />
        </div>
      </TitleLayout>
    );
  }

  return (
    <TitleLayout title={"Final Projects"}>
      <div className="w-full mx-auto p-6 min-h-screen space-y-4">
        {levelToolbar}

        <List
          grid={{ gutter: 16, xs: 1, sm: 1, md: 1, lg: 1, xl: 1, xxl: 1 }}
          dataSource={projects}
          renderItem={project => (
            <List.Item>
              <ProjectCard project={project} handleViewProjectDetails={handleViewProjectDetails} />
            </List.Item>
          )}
        />
      </div>
    </TitleLayout>
  )
}

export default FinalProjectStudentView