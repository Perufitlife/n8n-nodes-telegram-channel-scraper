import { IExecuteFunctions, INodeProperties } from 'n8n-workflow';

// Helper functions for parameter extraction
function getFixedCollectionParam(
	context: IExecuteFunctions,
	paramName: string,
	itemIndex: number,
	optionName: string,
	transformType: 'passthrough' | 'mapValues',
): Record<string, any> {
	const param = context.getNodeParameter(paramName, itemIndex, {}) as { [key: string]: any[] };
	if (!param?.[optionName]?.length) return {};

	let result = param[optionName];
	if (transformType === 'mapValues') {
		result = result.map((item: any) => item.value);
	}
	return { [paramName]: result };
}

function getJsonParam(context: IExecuteFunctions, paramName: string, itemIndex: number): Record<string, any> {
	try {
		const rawValue = context.getNodeParameter(paramName, itemIndex);
		if (typeof rawValue === 'string' && rawValue.trim() === '') {
			return {};
		}
		return { [paramName]: typeof rawValue === 'string' ? JSON.parse(rawValue) : rawValue };
	} catch (error) {
		throw new Error(`Invalid JSON in parameter "${paramName}": ${(error as Error).message}`);
	}
}

function getOptionalParam(context: IExecuteFunctions, paramName: string, itemIndex: number): Record<string, any> {
	const value = context.getNodeParameter(paramName, itemIndex);
	return value !== undefined && value !== null && value !== '' ? { [paramName]: value } : {};
}

export function buildActorInput(
	context: IExecuteFunctions,
	itemIndex: number,
	defaultInput: Record<string, any>,
): Record<string, any> {
	return {
		...defaultInput,
		// Channels (channels)
		...getFixedCollectionParam(context, 'channels', itemIndex, 'values', 'mapValues'),
		// Channel URLs (alternative input) (startUrls)
		...getFixedCollectionParam(context, 'startUrls', itemIndex, 'items', 'passthrough'),
		// Max messages per channel (maxMessages)
		maxMessages: context.getNodeParameter('maxMessages', itemIndex),
		// Keyword filter (optional) (searchKeyword)
		...getOptionalParam(context, 'searchKeyword', itemIndex),
		// Date from (optional) (dateFrom)
		...getOptionalParam(context, 'dateFrom', itemIndex),
		// Date to (optional) (dateTo)
		...getOptionalParam(context, 'dateTo', itemIndex),
		// Include channel metadata (includeChannelMetadata)
		includeChannelMetadata: context.getNodeParameter('includeChannelMetadata', itemIndex),
		// Proxy configuration (proxyConfiguration)
		...getJsonParam(context, 'proxyConfiguration', itemIndex),
	};
}

const authenticationProperties: INodeProperties[] = [
	{
		displayName: 'Authentication',
		name: 'authentication',
		type: 'options',
		options: [
			{
				name: 'API Key',
				value: 'apifyApi',
			},
			{
				name: 'OAuth2',
				value: 'apifyOAuth2Api',
			},
		],
		default: 'apifyApi',
		description: 'Choose which authentication method to use',
	},
];

export const actorProperties: INodeProperties[] = [
  {
    "displayName": "Channels",
    "name": "channels",
    "description": "Public Telegram channel usernames or URLs. Accepts 'durov', '@durov', or 'https://t.me/durov'.",
    "required": false,
    "default": {},
    "type": "fixedCollection",
    "typeOptions": {
      "multipleValues": true
    },
    "options": [
      {
        "name": "values",
        "displayName": "Values",
        "values": [
          {
            "displayName": "Value",
            "name": "value",
            "type": "string",
            "default": ""
          }
        ]
      }
    ]
  },
  {
    "displayName": "Channel URLs (alternative input)",
    "name": "startUrls",
    "description": "Optional list of t.me channel URLs. Merged with 'channels'.",
    "required": false,
    "default": {},
    "type": "fixedCollection",
    "typeOptions": {
      "multipleValues": true
    },
    "options": [
      {
        "name": "items",
        "displayName": "items",
        "values": [
          {
            "displayName": "item",
            "name": "url",
            "type": "string",
            "default": ""
          }
        ]
      }
    ]
  },
  {
    "displayName": "Max messages per channel",
    "name": "maxMessages",
    "description": "Maximum number of messages to scrape per channel (paginates backwards through history).",
    "required": false,
    "default": 100,
    "type": "number",
    "typeOptions": {
      "minValue": 1,
      "maxValue": 10000
    }
  },
  {
    "displayName": "Keyword filter (optional)",
    "name": "searchKeyword",
    "description": "Keep only messages whose text or hashtags contain this keyword (case-insensitive). Leave empty for all messages.",
    "required": false,
    "default": "",
    "type": "string"
  },
  {
    "displayName": "Date from (optional)",
    "name": "dateFrom",
    "description": "Only keep messages posted on or after this date. ISO format, e.g. 2026-01-01. Scraping stops early once it pages past this date.",
    "required": false,
    "default": "",
    "type": "string"
  },
  {
    "displayName": "Date to (optional)",
    "name": "dateTo",
    "description": "Only keep messages posted on or before this date. ISO format, e.g. 2026-06-01.",
    "required": false,
    "default": "",
    "type": "string"
  },
  {
    "displayName": "Include channel metadata",
    "name": "includeChannelMetadata",
    "description": "Push a channel-level record (title, description, subscriber count, photo) per channel.",
    "required": false,
    "default": true,
    "type": "boolean"
  },
  {
    "displayName": "Proxy configuration",
    "name": "proxyConfiguration",
    "description": "Optional. Public preview pages work without a proxy, but enable proxies for very large jobs or if rate-limited.",
    "required": false,
    "default": "{\"useApifyProxy\":false}",
    "type": "json"
  }
];

export const properties: INodeProperties[] = [...actorProperties, ...authenticationProperties];