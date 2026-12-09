import { useEffect, useMemo, useState } from 'react';
import { Modal, Form, Input, InputNumber, Select, Radio, Tabs, message } from 'antd';
import courseStore from '@stores/CourseStore';
import { DEFAULT_COURSE_LEVEL, DEFAULT_NUMBER_OF_INSTALLMENTS } from '@utils/constants';
import { toCourseLevel } from '@utils/helper';
import ModulesFormSection from './ModulesFormSection';
import ImagesSelector from './ImagesSelector';
import MaterialItemsSelector from './MaterialItemsSelector';
import ProjectPhasesFormSection from './ProjectPhasesFormSection';

const { Option } = Select;
const { TabPane } = Tabs;

function EditCourseModal({ course, visible, onCancel, onSave }) {
    const [form] = Form.useForm();
    const { updateCourse, loading, courses } = courseStore();
    const [syllabusType, setSyllabusType] = useState('general');

    const levelOptions = useMemo(() => (
        Array.from(new Set((courses || []).map(c => c.level).filter(Boolean)))
            .map(level => ({ label: level, value: level }))
    ), [courses]);

    useEffect(() => {
        if (visible && course) {
            const formValues = {
                course_name: course.course_name,
                total_session: course.total_session,
                rate: course.rate,
                duration_count: course.duration?.count,
                duration_type: course.duration?.type || 'month',
                syllabusType: course.syllabusType || 'general',
                level: [course.level || DEFAULT_COURSE_LEVEL],
                numberOfInstallments: course.numberOfInstallments || DEFAULT_NUMBER_OF_INSTALLMENTS,
                images: course.images || [],
                modules: course.modules || [],
                // Normalize: items may be plain IDs or populated objects
                defaultMaterialItems: (course.defaultMaterialItems || []).map(item =>
                    typeof item === 'object' ? item._id : item
                ),
                projectPhases: (course.projectPhases || []).map(phase => ({
                    _id: phase._id,
                    title: phase.title || '',
                    description: phase.description || '',
                    requiresSubject: phase.requiresSubject || false,
                })),
            };

            form.setFieldsValue(formValues);
            setSyllabusType(course.syllabusType || 'general');
        }
    }, [visible, course, form]);

    // Helper to normalize modules — ensures topics are stored as [{name, sessionsRequired}]
    const normalizeModules = (modules) => {
        if (!modules || modules.length === 0) return modules;

        return modules.map(module => ({
            ...module,
            units: module.units?.map(unit => ({
                ...unit,
                topics: (unit.topics || []).map(topic => {
                    if (typeof topic === 'string') {
                        // Legacy: plain string -> object
                        return { name: topic.trim(), sessionsRequired: 0 };
                    }
                    return { name: topic.name || '', sessionsRequired: topic.sessionsRequired || 0 };
                }).filter(t => t.name)
            })) || []
        }));
    };

    const handleSubmit = async () => {
        try {
            const values = await form.validateFields();

            const courseData = {
                course_name: values.course_name,
                total_session: values.total_session,
                rate: values.rate,
                duration: {
                    count: values.duration_count,
                    type: values.duration_type,
                },
                syllabusType: values.syllabusType || 'general',
                level: toCourseLevel(values.level) || DEFAULT_COURSE_LEVEL,
                numberOfInstallments: values.numberOfInstallments || DEFAULT_NUMBER_OF_INSTALLMENTS,
            };

            // Add optional fields only if they have values
            if (values.syllabusType === 'custom' && values.images && values.images.length > 0) {
                courseData.images = values.images.map(img => ({
                    name: img.name,
                    url: img.url,
                    sessionsRequired: img.sessionsRequired || 0
                }));
            } else {
                // Clear images if switching to general type
                courseData.images = [];
            }

            if (values.modules && values.modules.length > 0) {
                courseData.modules = normalizeModules(values.modules);
            } else {
                courseData.modules = [];
            }

            if (values.defaultMaterialItems && values.defaultMaterialItems.length > 0) {
                courseData.defaultMaterialItems = values.defaultMaterialItems;
            } else {
                courseData.defaultMaterialItems = [];
            }

            // Always send projectPhases so backend can sync (add/update/remove)
            courseData.projectPhases = (values.projectPhases || []).map(phase => ({
                _id: phase._id || undefined,
                title: phase.title,
                description: phase.description || '',
                requiresSubject: phase.requiresSubject || false,
            }));

            await updateCourse(course._id, courseData);
            message.success('Course updated successfully');
            onSave();
            form.resetFields();
        } catch (error) {
            if (error.errorFields) {
                message.error('Please fill in all required fields');
            }
        }
    };

    const handleCancel = () => {
        form.resetFields();
        onCancel();
    };

    return (
        <Modal
            title="Edit Course"
            open={visible}
            onCancel={handleCancel}
            onOk={handleSubmit}
            confirmLoading={loading}
            okText="Update Course"
            width={800}
            style={{ top: 20 }}
        >
            <Form
                form={form}
                layout="vertical"
            >
                <Tabs defaultActiveKey="1">
                    {/* Basic Information Tab */}
                    <TabPane tab="Basic Info" key="1" forceRender>
                        <Form.Item
                            name="course_name"
                            label="Course Name"
                            rules={[{ required: true, message: 'Please enter course name' }]}
                        >
                            <Input placeholder="Enter course name" />
                        </Form.Item>

                        <Form.Item
                            name="level"
                            label="Level"
                            tooltip="Groups courses for pickers (e.g. the enroll modal shows level1 by default). Pick an existing level or type a new one."
                            rules={[{ required: true, message: 'Please select or enter a level' }]}
                        >
                            <Select
                                mode="tags"
                                maxCount={1}
                                options={levelOptions}
                                placeholder="Select or type a level (e.g. level1)"
                            />
                        </Form.Item>

                        <Form.Item
                            name="total_session"
                            label="Total Sessions"
                            rules={[{ required: true, message: 'Please enter total sessions' }]}
                        >
                            <InputNumber
                                min={1}
                                placeholder="Enter number of sessions"
                                style={{ width: '100%' }}
                            />
                        </Form.Item>

                        <Form.Item
                            name="rate"
                            label="Rate (₹)"
                            rules={[{ required: true, message: 'Please enter course rate' }]}
                        >
                            <InputNumber
                                min={0}
                                placeholder="Enter course rate"
                                style={{ width: '100%' }}
                                prefix="₹"
                            />
                        </Form.Item>

                        <Form.Item
                            name="numberOfInstallments"
                            label="Default Number of Installments"
                            tooltip="Pre-fills the installment count in the enroll modal when this course is selected with a monthly payment plan. Staff can still override it per enrollment."
                            rules={[{ required: true, message: 'Please enter the default number of installments' }]}
                        >
                            <InputNumber
                                min={1}
                                placeholder="e.g. 6"
                                style={{ width: '100%' }}
                            />
                        </Form.Item>

                        <div className="flex gap-4">
                            <Form.Item
                                name="duration_count"
                                label="Duration Count"
                                rules={[{ required: true, message: 'Please enter duration' }]}
                                style={{ flex: 1 }}
                            >
                                <InputNumber
                                    min={1}
                                    placeholder="Enter duration"
                                    style={{ width: '100%' }}
                                />
                            </Form.Item>

                            <Form.Item
                                name="duration_type"
                                label="Duration Type"
                                rules={[{ required: true, message: 'Please select duration type' }]}
                                style={{ flex: 1 }}
                            >
                                <Select placeholder="Select type">
                                    <Option value="day">Day(s)</Option>
                                    <Option value="month">Month(s)</Option>
                                </Select>
                            </Form.Item>
                        </div>
                    </TabPane>

                    {/* Syllabus Configuration Tab */}
                    <TabPane tab="Syllabus" key="2" forceRender>
                        <Form.Item
                            name="syllabusType"
                            label="Syllabus Type"
                        >
                            <Radio.Group onChange={(e) => setSyllabusType(e.target.value)}>
                                <Radio value="general">General</Radio>
                                <Radio value="custom">Custom</Radio>
                            </Radio.Group>
                        </Form.Item>

                        {syllabusType === 'custom' && (
                            <Form.Item
                                name="images"
                                label="Syllabus Images"
                            >
                                <ImagesSelector />
                            </Form.Item>
                        )}
                    </TabPane>

                    {/* Modules Tab - Only for General Type */}
                    {syllabusType === 'general' && (
                        <TabPane tab="Modules" key="3" forceRender>
                            <Form.Item
                                name="modules"
                                label="Course Modules"
                            >
                                <ModulesFormSection />
                            </Form.Item>
                        </TabPane>
                    )}

                    {/* Materials Tab */}
                    <TabPane tab="Materials" key="4" forceRender>
                        <Form.Item
                            name="defaultMaterialItems"
                            label="Default Materials"
                        >
                            <MaterialItemsSelector />
                        </Form.Item>
                    </TabPane>

                    {/* Project Phases Tab */}
                    <TabPane tab="Project Phases" key="5" forceRender>
                        <ProjectPhasesFormSection />
                    </TabPane>
                </Tabs>
            </Form>
        </Modal>
    );
}

export default EditCourseModal;
