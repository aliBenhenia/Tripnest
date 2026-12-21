"use client";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  DeleteOutlined, 
  CalendarOutlined,
  SearchOutlined,
  FilterOutlined
} from '@ant-design/icons';
import { MapPin } from "lucide-react"; // nice map icon

import { 
  Button, 
  Card, 
  Space, 
  Input, 
  Select, 
  Empty, 
  Spin, 
  Modal,
  Typography,
  Badge
} from 'antd';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { hasSession, loginAddress, saves, type SavedPlace } from '@/lib/api';
import PlanVisitModal from '@/components/PlanVisitModal';

const { Title, Text } = Typography;

const SavedPage = () => {
  const router = useRouter();
  const [savedItems, setSavedItems] = useState<SavedPlace[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<SavedPlace | null>(null);
  const [planning, setPlanning] = useState<SavedPlace | null>(null);

  useEffect(() => {
    if (!hasSession()) {
      router.replace(loginAddress());
      return;
    }
    saves.list()
      .then(setSavedItems)
      .catch((error) => toast.error(error.message))
      .finally(() => setLoading(false));
  }, [router]);

  const handleDeleteItem = async (itemId: string) => {
    try {
      await saves.remove(itemId);
      setSavedItems((items) => items.filter((item) => item._id !== itemId));
      toast.success('Item removed from favorites');
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  const filteredItems = (Array.isArray(savedItems) ? savedItems : []).filter(item => {
    if (!item || typeof item !== 'object') return false;
    const search = searchTerm.toLowerCase();
    const name = (item.name || '').toLowerCase();
    const description = (item.description || '').toLowerCase();
    const matchesSearch = name.includes(search) ||
                         description.includes(search);
    const matchesFilter = filterType === 'all' || item.type === filterType;
    return matchesSearch && matchesFilter;
  });

  const types = [...new Set(savedItems.map((item) => item.type).filter(Boolean))] as string[];
  const COLORS: Record<string, string> = { Beach: 'cyan', Photography: 'purple', Tour: 'blue', Travel: 'green', City: 'orange' };
  const ICONS: Record<string, string> = { Beach: '🏖️', Photography: '📷', Tour: '🏛️', Travel: '🏨', City: '🏙️' };
  const getTypeColor = (type = '') => COLORS[type] || 'default';
  const getTypeIcon = (type = '') => ICONS[type] || '📍';

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <Title level={2} className="text-gray-800 mb-2">
            My Saved Items
          </Title>
          <Text type="secondary" className="text-lg">
            {savedItems.length} {savedItems.length === 1 ? 'item' : 'items'} saved
          </Text>
        </motion.div>

        {/* Controls */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-xl shadow-sm p-6 mb-8"
        >
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
              <div className="relative flex-1 min-w-64">
                <Input
                  placeholder="Search saved items..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  prefix={<SearchOutlined className="text-gray-400" />}
                  className="rounded-lg"
                />
              </div>
              <Select
                value={filterType}
                onChange={setFilterType}
                className="w-full sm:w-48 rounded-lg"
                suffixIcon={<FilterOutlined className="text-gray-400" />}
              >
                <Select.Option value="all">All Types</Select.Option>
                {types.map((type) => (
                  <Select.Option key={type} value={type}>{type}</Select.Option>
                ))}
              </Select>
            </div>
            <Button
              type="primary"
              onClick={() => router.push('/explore')}
              className="bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              Explore places
            </Button>
          </div>
        </motion.div>

        {/* Items Grid */}
        <AnimatePresence>
          {filteredItems.length > 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {filteredItems.map((item, index) => (
                <motion.div
                  key={item._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  whileHover={{ y: -5 }}
                  
                >
                  <Card
                    hoverable
                    className="rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300"
                    cover={
                      item.imageUrl ? (
                        <div className="h-48 overflow-hidden">
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                          />
                        </div>
                      ) : (
                        <div className="h-48 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                          <span className="text-4xl">📷</span>
                        </div>
                      )
                    }
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-2xl">{getTypeIcon(item.type)}</span>
                          <Title level={4} className="m-0 text-gray-800">
                            {item.name}
                          </Title>
                        </div>
                        <Badge 
                          color={getTypeColor(item.type)} 
                          text={(item.type || 'item').charAt(0).toUpperCase() + (item.type || 'item').slice(1)}
                          className="text-xs"
                        />
                      </div>
                      <Button
                        aria-label="Remove"
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        onClick={(e) => {
                          e.stopPropagation();
                          setItemToDelete(item);
                          setDeleteModalVisible(true);
                        }}
                        className="text-red-500 hover:text-red-700"
                      />
                    </div>
                    
                    <Text type="secondary" className="block mb-3 line-clamp-2">
                      {(item.description || '').length > 100 
                        ? `${(item.description || '').slice(0, 100)}...` 
                        : item.description}
                        
                    </Text>
                    
                    <div className="flex justify-between items-center mt-4">
                      {/* <Space>
                        {item.latitude && item.longitude && (
                          <span className="text-sm text-gray-500">
                            📍 {item.latitude.toFixed(4)}, {item.longitude.toFixed(4)}
                          </span>
                        )}
                      </Space> */}
                      <Space>
  {item.latitude && item.longitude && (
    <div className="flex items-center gap-2 text-sm text-gray-500">
      {/* <span>
        📍 {item.latitude.toFixed(4)}, {item.longitude.toFixed(4)}
      </span> */}
      <Button
        // size=""
        type="primary"
 className="bg-blue-600 hover:bg-blue-700"        icon={<MapPin size={16} />}
        onClick={() =>
          window.open(
            `https://www.google.com/maps?q=${item.latitude},${item.longitude}`,
            "_blank"
          )
        }
      >
        View Map
      </Button>
    </div>
  )}
</Space>
                      <Button
                        type="primary"
                        icon={<CalendarOutlined />}
                        className="bg-blue-600 hover:bg-blue-700"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPlanning(item);
                        }}
                      >
                        Plan Visit
                      </Button>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-16"
            >
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  <div>
                    <Title level={4} className="text-gray-600 mb-2">
                      {savedItems.length ? 'Nothing matches your search' : 'No saved items yet'}
                    </Title>
                    <Text type="secondary">
                      Start exploring and save your favorite places!
                    </Text>
                  </div>
                }
              />
              <Button
                type="primary"
                onClick={() => router.push('/explore')}
                className="mt-4 bg-blue-600 hover:bg-blue-700"
              >
                Explore Places
              </Button>
            </motion.div>
          )}
        </AnimatePresence>

        <PlanVisitModal
          open={!!planning}
          onClose={() => setPlanning(null)}
          place={{ name: planning?.name, notes: planning?.description }}
        />

        {/* Delete Confirmation Modal */}
        <Modal
          title="Remove from Favorites"
          open={deleteModalVisible}
          onCancel={() => setDeleteModalVisible(false)}
          footer={[
            <Button key="cancel" onClick={() => setDeleteModalVisible(false)}>
              Cancel
            </Button>,
            <Button
              key="delete"
              type="primary"
              danger
              onClick={() => {
                if (itemToDelete) {
                  handleDeleteItem(itemToDelete._id);
                  setDeleteModalVisible(false);
                  setItemToDelete(null);
                }
              }}
            >
              Remove
            </Button>,
          ]}
        >
          <p>Are you sure you want to remove "{itemToDelete?.name}" from your favorites?</p>
        </Modal>
      </div>
    </div>
  );
};

export default SavedPage;