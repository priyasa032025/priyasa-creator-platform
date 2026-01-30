const express = require('express');
const router = express.Router();
const WhatsappTemplateMapping = require('../models/WhatsappTemplateMapping');
const TemplateParameterService = require('../services/templateParameterService');
const { requirePermission } = require('../middlewares/permission');
const auditLogger = require('../middlewares/auditLogger');

/**
 * Get all template parameter mappings
 * GET /api/admin/template-mappings
 */
router.get('/', requirePermission('view_whatsapp_templates'), async (req, res) => {
  try {
    const mappings = await TemplateParameterService.getAllTemplateMappings();
    res.json({ success: true, mappings });
  } catch (error) {
    console.error('Error fetching mappings:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Get mappings for a specific template
 * GET /api/admin/template-mappings/:templateName
 */
router.get('/:templateName', requirePermission('view_whatsapp_templates'), async (
  req,
  res
) => {
  try {
    const { templateName } = req.params;
    const mappings = await TemplateParameterService.getTemplateMappings(templateName);
    res.json({ success: true, templateName, mappings });
  } catch (error) {
    console.error('Error fetching template mappings:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Create a new template parameter mapping
 * POST /api/admin/template-mappings
 */
router.post('/', requirePermission('manage_whatsapp_templates'), auditLogger, async (
  req,
  res
) => {
  try {
    const {
      templateName,
      paramName,
      sourceType,
      sourceField,
      defaultValue,
      transformFunction,
      required,
      paramOrder,
      description,
      exampleValue,
    } = req.body;

    // Validate
    const validation = TemplateParameterService.validateMapping({
      templateName,
      paramName,
      sourceType,
      sourceField,
      transformFunction,
    });

    if (!validation.valid) {
      return res.status(400).json({ success: false, errors: validation.errors });
    }

    // Create mapping
    const mapping = await WhatsappTemplateMapping.create({
      templateName,
      paramName,
      sourceType,
      sourceField: sourceField || null,
      defaultValue: defaultValue || null,
      transformFunction: transformFunction || null,
      required: required !== false,
      paramOrder: paramOrder || 1,
      description: description || null,
      exampleValue: exampleValue || null,
      createdBy: req.user?.id,
    });

    // Audit log
    req.audit = {
      action: 'create_template_mapping',
      category: 'whatsapp',
      details: {
        templateName,
        paramName,
        sourceType,
      },
    };

    res.status(201).json({ success: true, mapping });
  } catch (error) {
    console.error('Error creating mapping:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Update a template parameter mapping
 * PATCH /api/admin/template-mappings/:templateName/:paramName
 */
router.patch('/:templateName/:paramName', requirePermission('manage_whatsapp_templates'), auditLogger, async (
  req,
  res
) => {
  try {
    const { templateName, paramName } = req.params;
    const updateData = req.body;

    // Validate if transformFunction changed
    if (updateData.transformFunction) {
      const validation = TemplateParameterService.validateMapping({
        templateName,
        paramName,
        sourceType: updateData.sourceType || 'custom',
        sourceField: updateData.sourceField,
        transformFunction: updateData.transformFunction,
      });

      if (!validation.valid) {
        return res.status(400).json({ success: false, errors: validation.errors });
      }
    }

    const mapping = await WhatsappTemplateMapping.findOne({
      where: { templateName, paramName },
    });

    if (!mapping) {
      return res.status(404).json({ success: false, error: 'Mapping not found' });
    }

    // Update
    await mapping.update({
      ...updateData,
      updatedBy: req.user?.id,
    });

    // Audit log
    req.audit = {
      action: 'update_template_mapping',
      category: 'whatsapp',
      details: {
        templateName,
        paramName,
        changes: updateData,
      },
    };

    res.json({ success: true, mapping });
  } catch (error) {
    console.error('Error updating mapping:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Delete a template parameter mapping
 * DELETE /api/admin/template-mappings/:templateName/:paramName
 */
router.delete('/:templateName/:paramName', requirePermission('manage_whatsapp_templates'), auditLogger, async (
  req,
  res
) => {
  try {
    const { templateName, paramName } = req.params;

    const mapping = await WhatsappTemplateMapping.findOne({
      where: { templateName, paramName },
    });

    if (!mapping) {
      return res.status(404).json({ success: false, error: 'Mapping not found' });
    }

    await mapping.destroy();

    // Audit log
    req.audit = {
      action: 'delete_template_mapping',
      category: 'whatsapp',
      details: {
        templateName,
        paramName,
      },
    };

    res.json({ success: true, message: 'Mapping deleted' });
  } catch (error) {
    console.error('Error deleting mapping:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Test parameter resolution
 * POST /api/admin/template-mappings/test/resolve
 */
router.post('/test/resolve', requirePermission('manage_whatsapp_templates'), async (
  req,
  res
) => {
  try {
    const { templateName, data } = req.body;

    if (!templateName || !data) {
      return res.status(400).json({
        success: false,
        error: 'templateName and data are required',
      });
    }

    const resolved = await TemplateParameterService.resolveParameters(templateName, data);

    res.json({
      success: true,
      templateName,
      resolved,
      message: 'Parameters resolved successfully',
    });
  } catch (error) {
    console.error('Error testing parameter resolution:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

/**
 * Get available source types and transformations
 * GET /api/admin/template-mappings/meta/available
 */
router.get('/meta/available', requirePermission('view_whatsapp_templates'), (req, res) => {
  res.json({
    success: true,
    sourceTypes: ['customer', 'order', 'product', 'creator', 'custom', 'system'],
    transformations: [
      'toUpperCase',
      'toLowerCase',
      'capitalize',
      'formatDate',
      'formatCurrency',
      'formatPhone',
      'formatPercentage',
      'truncate50',
      'truncate100',
      'removeSpecialChars',
      'slugify',
    ],
    systemFields: [
      'current_date',
      'current_time',
      'current_datetime',
      'year',
      'month',
      'day',
    ],
  });
});

module.exports = router;
