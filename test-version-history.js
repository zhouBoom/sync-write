const axios = require('axios');

const baseURL = 'http://localhost:3001';

// 测试版本历史功能
async function testVersionHistory() {
  try {
    // 0. 登录获取授权令牌
    console.log('0. 登录获取授权令牌');
    const loginResponse = await axios.post(`${baseURL}/api/auth/login`, {
      username: 'testuser',
      password: 'testpassword'
    });
    console.log('登录成功:', loginResponse.data);
    const token = loginResponse.data.token;

    // 设置axios默认授权头
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

    // 1. 创建一个新文档
    console.log('1. 创建一个新文档');
    const documentId = `test-doc-${Date.now()}`;
    const createResponse = await axios.post(`${baseURL}/api/documents/create`, {
      id: documentId,
      title: '测试文档',
      content: '这是测试文档的初始内容'
    });
    console.log('文档创建成功:', createResponse.data);

    // 2. 手动保存文档，生成第一个版本
    console.log('2. 手动保存文档，生成第一个版本');
    const saveResponse1 = await axios.put(`${baseURL}/api/documents/${documentId}`, {
      action: 'publishDraft'
    });
    console.log('文档保存成功:', saveResponse1.data);

    // 3. 修改文档内容
    console.log('3. 修改文档内容');
    const updateResponse = await axios.put(`${baseURL}/api/documents/${documentId}`, {
      content: '这是测试文档的修改内容',
      action: 'updateDraft'
    });
    console.log('文档内容修改成功:', updateResponse.data);

    // 4. 手动保存文档，生成第二个版本
    console.log('4. 手动保存文档，生成第二个版本');
    const saveResponse2 = await axios.put(`${baseURL}/api/documents/${documentId}`, {
      action: 'publishDraft'
    });
    console.log('文档保存成功:', saveResponse2.data);

    // 5. 获取文档的所有版本
    console.log('5. 获取文档的所有版本');
    const versionsResponse = await axios.get(`${baseURL}/api/documents/${documentId}?versions=true`);
    console.log('文档版本列表:', versionsResponse.data);
    const versions = versionsResponse.data;

    // 6. 获取特定版本的内容
    console.log('6. 获取特定版本的内容');
    const versionId = versions[0].id;
    const versionResponse = await axios.get(`${baseURL}/api/documents/${documentId}?versionId=${versionId}`);
    console.log('特定版本内容:', versionResponse.data);

    // 7. 恢复到特定版本
    console.log('7. 恢复到特定版本');
    const restoreResponse = await axios.put(`${baseURL}/api/documents/${documentId}`, {
      action: 'restoreToVersion',
      versionId: versions[1].id
    });
    console.log('版本恢复成功:', restoreResponse.data);

    console.log('版本历史功能测试完成！');
  } catch (error) {
    console.error('版本历史功能测试失败:', error.response ? error.response.data : error.message);
  }
}

// 运行测试
 testVersionHistory();